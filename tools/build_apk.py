r"""Android ilovasini (APK) yig'adi: Gradle'siz, faqat Android SDK vositalari bilan.

Ishga tushirish (loyiha papkasidan):
  py tools/build_apk.py               APK yig'adi va imzolaydi (imzo kaliti bo'lmasa, avval yaratadi)
  py tools/build_apk.py --make-key    faqat imzo kalitini yaratadi

Bosqichlar: veb-fayllar -> assets/www, aapt2 (resurslar va manifest), javac, d8 (dex), zip, zipalign, apksigner.
Natija: dist/Moliyaviy-reja.apk

Vositalar (JDK 17, Android SDK: platforms/android-34 va build-tools) shu yerda qidiriladi:
  %LOCALAPPDATA%\Android\jdk-17, %LOCALAPPDATA%\Android\Sdk, kalitlar: %LOCALAPPDATA%\Android\keys
Boshqa joy uchun muhit o'zgaruvchilari: JAVA_HOME, ANDROID_HOME, MR_KEYS_DIR (yoki umumiy papka: MR_ANDROID_DIR).

IMZO KALITI: ilovani keyinchalik YANGILASH uchun har safar AYNAN SHU kalit bilan imzolash shart. Kalit va parol fayli
keys papkasida turadi (loyiha papkasidan tashqarida, git'ga tushmaydi). Ularni yo'qotmang va boshqalarga bermang:
yo'qolsa, yangi versiyani eski ustiga o'rnatib bo'lmaydi (avval eskisini o'chirish kerak, ma'lumotlar ham o'chadi).
"""
import argparse
import glob
import hashlib
import os
import re
import secrets
import shutil
import subprocess
import sys
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ANDROID = os.path.join(ROOT, 'android')
BUILD = os.path.join(ROOT, 'build', 'android')
DIST = os.path.join(ROOT, 'dist')

MIN_SDK = 24
TARGET_SDK = 34
PLATFORM = 'android-34'
APK_NAME = 'Moliyaviy-reja.apk'
KEY_ALIAS = 'moliyaviy'
WEB_FILES = ['index.html', os.path.join('icons', 'icon.svg')]
WEB_DIRS = ['css', 'js']


def die(msg):
    print('XATO:', msg)
    sys.exit(1)


def run(cmd, what):
    print('  >', what)
    r = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
    if r.returncode != 0:
        print(r.stdout)
        die('%s bajarilmadi (kod %d)' % (what, r.returncode))
    return r.stdout


def find_tools():
    base = os.environ.get('MR_ANDROID_DIR') or os.path.join(os.environ.get('LOCALAPPDATA') or os.path.expanduser('~'), 'Android')
    jdk = os.environ.get('JAVA_HOME') or os.path.join(base, 'jdk-17')
    sdk = os.environ.get('ANDROID_HOME') or os.path.join(base, 'Sdk')
    keys = os.environ.get('MR_KEYS_DIR') or os.path.join(base, 'keys')
    exe = '.exe' if os.name == 'nt' else ''
    bt_root = os.path.join(sdk, 'build-tools')
    if not os.path.isdir(bt_root):
        die('Android SDK build-tools topilmadi: ' + bt_root)
    versions = sorted(os.listdir(bt_root), key=lambda v: [int(p) if p.isdigit() else 0 for p in re.split(r'[.\-]', v)])
    bt = os.path.join(bt_root, versions[-1])
    t = {
        'java': os.path.join(jdk, 'bin', 'java' + exe),
        'javac': os.path.join(jdk, 'bin', 'javac' + exe),
        'keytool': os.path.join(jdk, 'bin', 'keytool' + exe),
        'aapt2': os.path.join(bt, 'aapt2' + exe),
        'zipalign': os.path.join(bt, 'zipalign' + exe),
        'd8': os.path.join(bt, 'lib', 'd8.jar'),
        'apksigner': os.path.join(bt, 'lib', 'apksigner.jar'),
        'android_jar': os.path.join(sdk, 'platforms', PLATFORM, 'android.jar'),
    }
    for k, v in t.items():
        if not os.path.exists(v):
            die('topilmadi (%s): %s' % (k, v))
    t['keys'] = keys
    return t


def key_paths(t):
    return os.path.join(t['keys'], 'moliyaviy-reja.p12'), os.path.join(t['keys'], 'moliyaviy-reja.parol.txt')


def make_key(t):
    ks, pw = key_paths(t)
    if os.path.exists(ks):
        die('imzo kaliti allaqachon bor: ' + ks)
    os.makedirs(t['keys'], exist_ok=True)
    with open(pw, 'w', encoding='ascii') as f:
        f.write(secrets.token_urlsafe(24))
    run([t['keytool'], '-genkeypair', '-keystore', ks, '-storetype', 'PKCS12', '-alias', KEY_ALIAS,
         '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=Moliyaviy reja',
         '-storepass:file', pw, '-keypass:file', pw], 'imzo kaliti yaratilmoqda')
    print('Imzo kaliti yaratildi:', ks)
    print('Parol fayli:          ', pw)
    print('MUHIM: shu ikki faylning nusxasini xavfsiz joyda saqlang (ular yo\'qolsa, ilovani yangilab bo\'lmaydi).')


def app_version():
    with open(os.path.join(ROOT, 'js', 'views', 'settings.js'), encoding='utf-8') as f:
        src = f.read()
    m = re.search(r"APP_VERSION\s*=\s*'(\d+(?:\.\d+){0,2})'", src)
    if not m:
        die("APP_VERSION js/views/settings.js ichida topilmadi")
    name = m.group(1)
    p = [int(x) for x in name.split('.')] + [0, 0]
    return name, p[0] * 10000 + p[1] * 100 + p[2]


def build(t):
    name, code = app_version()
    print('Versiya: %s (kod %d)' % (name, code))

    # vaqtinchalik papkani tozalaymiz (faqat loyiha ichidagi build/android)
    build_abs = os.path.abspath(BUILD)
    if os.path.isdir(build_abs):
        if not build_abs.startswith(os.path.abspath(ROOT) + os.sep) or not build_abs.endswith(os.path.join('build', 'android')):
            die("kutilmagan build papkasi: " + build_abs)
        shutil.rmtree(build_abs)

    assets = os.path.join(BUILD, 'assets', 'www')
    os.makedirs(assets)
    for f in WEB_FILES:
        dst = os.path.join(assets, f)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, f), dst)
    for d in WEB_DIRS:
        shutil.copytree(os.path.join(ROOT, d), os.path.join(assets, d))
    n_assets = sum(len(fs) for _, _, fs in os.walk(os.path.join(BUILD, 'assets')))
    print('  > veb-fayllar nusxalandi: %d ta' % n_assets)

    res_zip = os.path.join(BUILD, 'res.zip')
    run([t['aapt2'], 'compile', '--dir', os.path.join(ANDROID, 'res'), '-o', res_zip], 'resurslar (aapt2 compile)')

    base = os.path.join(BUILD, 'base.apk')
    gen = os.path.join(BUILD, 'gen')
    os.makedirs(gen)
    run([t['aapt2'], 'link', '-o', base, '-I', t['android_jar'],
         '--manifest', os.path.join(ANDROID, 'AndroidManifest.xml'),
         '--min-sdk-version', str(MIN_SDK), '--target-sdk-version', str(TARGET_SDK),
         '--version-code', str(code), '--version-name', name,
         '--java', gen, '-A', os.path.join(BUILD, 'assets'), '--auto-add-overlay', res_zip], 'paket (aapt2 link)')

    classes = os.path.join(BUILD, 'classes')
    os.makedirs(classes)
    sources = (glob.glob(os.path.join(ANDROID, 'java', '**', '*.java'), recursive=True)
               + glob.glob(os.path.join(gen, '**', '*.java'), recursive=True))
    run([t['javac'], '-encoding', 'UTF-8', '-source', '8', '-target', '8', '-Xlint:-options',
         '-bootclasspath', t['android_jar'], '-d', classes] + sources, 'Java kodi (javac, %d fayl)' % len(sources))

    dex = os.path.join(BUILD, 'dex')
    os.makedirs(dex)
    class_files = glob.glob(os.path.join(classes, '**', '*.class'), recursive=True)
    run([t['java'], '-cp', t['d8'], 'com.android.tools.r8.D8', '--release', '--min-api', str(MIN_SDK),
         '--lib', t['android_jar'], '--output', dex] + class_files, 'dex (d8, %d sinf)' % len(class_files))

    with zipfile.ZipFile(base, 'a') as z:
        z.write(os.path.join(dex, 'classes.dex'), 'classes.dex', compress_type=zipfile.ZIP_DEFLATED)

    with zipfile.ZipFile(base) as z:
        arsc = z.getinfo('resources.arsc')
        if arsc.compress_type != zipfile.ZIP_STORED:
            die('resources.arsc siqilgan; Android 11+ uchun u siqilmagan bo\'lishi kerak')

    aligned = os.path.join(BUILD, 'aligned.apk')
    run([t['zipalign'], '-f', '-p', '4', base, aligned], 'tekislash (zipalign)')

    ks, pw = key_paths(t)
    if not os.path.exists(ks):
        make_key(t)
    os.makedirs(DIST, exist_ok=True)
    out = os.path.join(DIST, APK_NAME)
    run([t['java'], '-jar', t['apksigner'], 'sign', '--ks', ks, '--ks-key-alias', KEY_ALIAS,
         '--ks-pass', 'file:' + pw, '--out', out, aligned], 'imzolash (apksigner)')  # PKCS12: kalit paroli = ombor paroli
    print(run([t['java'], '-jar', t['apksigner'], 'verify', '--verbose', '--print-certs', out], 'imzoni tekshirish'))

    with open(out, 'rb') as f:
        digest = hashlib.sha256(f.read()).hexdigest()
    print('TAYYOR: %s' % out)
    print('  hajmi : %d bayt' % os.path.getsize(out))
    print('  sha256: %s' % digest)


def main():
    ap = argparse.ArgumentParser(description="Android APK yig'ish")
    ap.add_argument('--make-key', action='store_true', help='faqat imzo kalitini yaratish')
    args = ap.parse_args()
    t = find_tools()
    if args.make_key:
        make_key(t)
    else:
        build(t)


if __name__ == '__main__':
    main()
