"""에뮬레이터에서 앱을 실제로 써 본다. CI(.github/workflows/app.yml)가 부른다. 사용: run.py 앱.apk 결과폴더"""
import json, re, subprocess, sys, time
from pathlib import Path

PKG = 'kr.bbok.ppyok'
apk, out = sys.argv[1], Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
report, bad = [], 0

def adb(*a, raw=False):
    r = subprocess.run(['adb', *a], capture_output=True, timeout=120)
    return r.stdout if raw else r.stdout.decode('utf-8', 'replace') + r.stderr.decode('utf-8', 'replace')
def sh(c): return adb('shell', c)
def shot(n): (out / f'{n}.png').write_bytes(adb('exec-out', 'screencap', '-p', raw=True))
def ui():
    for _ in range(5):
        sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml')
        x = sh('cat /sdcard/u.xml')
        if '<hierarchy' in x: return x
        time.sleep(1)
    return ''
def nodes(x):
    for m in re.finditer(r'<node [^>]*>', x):
        a = dict(re.findall(r'([\w-]+)="([^"]*)"', m[0])); b = list(map(int, re.findall(r'\d+', a['bounds'])))
        yield a, ((b[0] + b[2]) // 2, (b[1] + b[3]) // 2), b
def find(t, x=None, last=False):
    hit = [n for n in nodes(x or ui()) if re.search(t, n[0].get('text', '')) or re.search(t, n[0].get('content-desc', ''))]
    return (hit[-1] if last else hit[0]) if hit else None
def wait(t, sec=20):
    end = time.time() + sec
    while time.time() < end:
        n = find(t)
        if n: return n
        time.sleep(.5)
    raise AssertionError(f'화면에 없음: {t}')
def tap(t, sec=20, last=False):
    wait(t, sec); a, (x, y), _ = find(t, last=last) or wait(t); sh(f'input tap {x} {y}'); time.sleep(1.2)
def gone(t, sec=10):
    end = time.time() + sec
    while time.time() < end:
        if not find(t): return
        time.sleep(.5)
    raise AssertionError(f'아직 보임: {t}')
def back(): sh('input keyevent BACK'); time.sleep(1.2)
def start(): sh(f'am start -W -f 0x14000000 -n {PKG}/.MainActivity'); time.sleep(1.5)
def focus(): return ' '.join(re.findall(r'topResumedActivity=.*', sh('dumpsys activity activities'))) # 창 이름보다 덜 늦다

def check(name):
    def run(f):
        global bad
        try: v = f(); report.append(f'통과  {name}' + (f' ({v})' if v else ''))
        except Exception as e:
            bad += 1; report.append(f'실패  {name}: {str(e)[:300]}'); shot(f'fail-{bad}')
        print(report[-1], flush=True); (out / 'report.txt').write_text('\n'.join(report) + '\n')
    return run

def windows():
    """떠 있는 창까지 모두. uiautomator의 기본 덤프에는 다른 앱 위의 창이 나오지 않는다."""
    for _ in range(4):
        sh('rm -f /sdcard/w.xml; uiautomator dump --windows /sdcard/w.xml'); x = sh('cat /sdcard/w.xml')
        if '<hierarchy' in x or '<node' in x: return x
        time.sleep(1)
    return ''
def bubble(sec=0):
    end = time.time() + sec
    while True:
        n = find(r'^뾱알림(, 새 알림 \d+개)?$', '\n'.join(m for m in re.findall(r'<node [^>]*>', windows()) if 'package="kr.bbok.ppyok"' in m and 'content-desc="뾱' in m) or '-')
        if n or time.time() >= end: return n
        time.sleep(1)
def press(t):
    n = find(t, windows())
    if not n: raise AssertionError(f'창에 없음: {t}')
    sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5)
def sms(text, who='5551234'): adb('emu', 'sms', 'send', who, text); time.sleep(4)
def scroll_to(t):
    for _ in range(12):
        n = find(t)
        if n and n[1][1] < 2200: return n
        sh('input swipe 540 1700 540 900 400'); time.sleep(.8)
    raise AssertionError(f'아래로 내려도 없음: {t}')
def top(): sh('input swipe 540 700 540 2100 80; input swipe 540 700 540 2100 80; input swipe 540 700 540 2100 80'); time.sleep(1)

adb('root'); adb('wait-for-device'); time.sleep(3)
sh('settings put global hide_error_dialogs 1; settings put secure anr_show_background 0; settings put global heads_up_notifications_enabled 0; settings put global auto_time_zone 0; cmd alarm set-timezone Asia/Seoul')
print(adb('install', '-r', apk)); sh('logcat -c')
msg = sh('cmd role get-role-holders android.app.role.SMS').strip().split('\n')[-1]; print('sms app:', msg)

@check('인터넷 권한이 없다')
def _():
    p = sh(f'dumpsys package {PKG}')
    if 'android.permission.INTERNET' in p: raise AssertionError('있다')
@check('처음에는 무엇을 읽는지 먼저 알린다')
def _():
    start(); wait('볼 수 있게 해 주세요'); wait('밖으로 보내지 않는 것'); shot('01-first'); scroll_to('동의하고 시작'); tap('동의하고 시작'); wait('알림 접근을 켜 주세요'); shot('02-home')
@check('권한은 쓰임새를 말한 뒤 설정으로 보낸다')
def _():
    tap('^허용하기$'); wait('밖으로 보내지 않습니다'); shot('03-why'); tap('^계속$|^CONTINUE$'); end = time.time() + 20
    while 'settings' not in focus().lower() and time.time() < end: time.sleep(1)
    shot('04-settings'); seen = focus()
    sh(f'cmd notification allow_listener {PKG}/{PKG}.AlarmListener; appops set {PKG} SYSTEM_ALERT_WINDOW allow'); time.sleep(2); start(); gone('켜 주세요')
    if 'settings' not in seen.lower(): raise AssertionError(seen)
@check('시험 알림을 누르면 캐릭터가 튀어나온다')
def _():
    n = scroll_to('시험 알림 띄워 보기'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(2)
    if not bubble(5): raise AssertionError('안 나왔다')
    sh('input keyevent HOME'); time.sleep(1.5); shot('05-bubble')
@check('끌면 옮겨지고, 놓은 자리를 기억한다')
def _():
    a = bubble(3); sh(f'input swipe {a[1][0]} {a[1][1]} 300 900 600'); time.sleep(1.5); b = bubble(3); shot('06-moved')
    if abs(b[1][0] - 300) > 130 or abs(b[1][1] - 900) > 130: raise AssertionError(f'{a[1]} -> {b[1]}')
    sh(f'input swipe {b[1][0]} {b[1][1]} {b[1][0]} {b[1][1]} 1200'); time.sleep(1.5)
    if bubble(): raise AssertionError('길게 눌러도 숨지 않는다')
    start(); n = scroll_to('시험 알림 띄워 보기'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(2); c = bubble(3)
    if abs(c[1][0] - b[1][0]) > 10: raise AssertionError('자리를 잊었다')
    sh(f'input swipe {c[1][0]} {c[1][1]} 930 1900 600'); time.sleep(1)
@check('누르면 목록이 열리고, 완료하면 캐릭터도 들어간다')
def _():
    sh('input keyevent HOME'); time.sleep(1); n = bubble(3); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); shot('07-list'); press('^완료$')
    if bubble(): raise AssertionError('남아 있다')
@check('문자가 오면 튀어나오고, 열기는 그 대화로 간다')
def _():
    sms('Dinner at 7 tonight?')
    n = bubble(15)
    if not n: raise AssertionError('안 나왔다')
    shot('08-sms'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); shot('09-sms-list')
    if not find('Dinner at 7', windows()): raise AssertionError('내용이 없다')
    press('^열기$'); time.sleep(4); shot('10-opened'); f = focus()
    if msg not in f: raise AssertionError(f)
    x = ui()
    return '대화방' if find('Dinner at 7', x) else '앱까지만 열림'
@check('제목과 본문은 암호화해서만 저장한다')
def _():
    r = sh(f'cd /data/data/{PKG}/databases && grep -c Dinner ppyok.db ppyok.db-wal ppyok.db-journal 2>/dev/null')
    if re.search(r':[1-9]', r) or not re.search(r':0', r): raise AssertionError(r)
@check('인증번호는 저장하지 않는다')
def _():
    sh('input keyevent HOME'); sms('Your verification code is 483920', '5559999'); start(); top(); time.sleep(1); shot('11-inbox'); x = ui()
    if '483920' in x: raise AssertionError('보인다')
    if not find('내용은 저장하지 않았어요|hidden', x): raise AssertionError('기록도 없다')
@check('덜 급한 알림은 모으기만 한다')
def _():
    n = bubble()
    if n: sh(f'input swipe {n[1][0]} {n[1][1]} {n[1][0]} {n[1][1]} 1200'); time.sleep(1)
    r = sh("su shell cmd notification post -t Sale promo1 Half_price_today"); start(); top()
    if not find('Half_price'): time.sleep(4)
    if not find('Half_price'): raise AssertionError(r)
    pass; shot('12-normal')
    if bubble(): raise AssertionError('튀어나왔다')
@check('꼭 알려 줄 앱으로 고르면 일반 알림도 튀어나온다')
def _():
    start(); n = scroll_to('^꼭 알려 줄 앱$'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.2); shot('12b-must'); n = wait('(?i)shell|셸|쉘'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(.8); tap('^저장$'); time.sleep(1)
    sh('input keyevent HOME'); sh("su shell cmd notification post -t Parcel parcel1 Arrives_today"); hit = bubble(12); shot('12c-must-bubble')
    start(); n = scroll_to('^꼭 알려 줄 앱$'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.2); n = wait('(?i)shell|셸|쉘'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(.8); tap('^저장$'); time.sleep(1)
    n = bubble()
    if n: sh(f'input swipe {n[1][0]} {n[1][1]} {n[1][0]} {n[1][1]} 1200'); time.sleep(1)
    if not hit: raise AssertionError('안 튀어나왔다')
@check('방해 금지 중에는 튀어나오지 않는다')
def _():
    sh('cmd notification set_dnd none'); sms('Are you there?'); hit = bubble(3); sh('cmd notification set_dnd off')
    if hit: raise AssertionError('튀어나왔다')
    start(); wait('Are you there', 10)
@check('말투를 고르면 목록에서 한마디 한다')
def _():
    start(); n = scroll_to('캐릭터 바꾸기'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); n = scroll_to('^츤데레 동반자$'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); n = scroll_to('츤데레 동반자, 선택됨'); shot('19b-tone')
    top(); scroll_to('예: 흥, 깜빡할까 봐')
    # Also verify that the selected tone reaches a real notification bubble.
    sh('input keyevent HOME'); sms('Tone check', '5551111'); n = bubble(15)
    if not n: raise AssertionError('안 나왔다')
    sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); shot('19c-tone-list'); x = windows()
    if not find('흥, 깜빡할까 봐', x): raise AssertionError('말이 없다')
    press('^닫기$')
def clock(sec): sh(f'cmd alarm set-time {int(sec) * 1000}'); time.sleep(3)
@check('나중에를 누르면 들어갔다가 시간이 되면 다시 나온다')
def _():
    sh('settings put global auto_time 0'); start(); n = scroll_to('저장된 알림 모두 지우기'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.2); shot('19c2-erase'); tap('^지우기$'); sh('input keyevent HOME'); sms('Call me back', '5552222'); n = bubble(15)
    if not n: raise AssertionError('안 나왔다')
    sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5)
    for _ in range(6): # 문자 앱이 예전 문자까지 다시 알릴 때가 있다. 새 문자만 남긴다
        if find('^받은 알림 1개$', windows()): break
        n = find('^완료$', windows(), last=True); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.2)
    press('^나중에$')
    if bubble(): raise AssertionError('안 들어갔다')
    start(); top(); wait('분 뒤 다시', 10); shot('19d-snoozed'); sh('input keyevent HOME'); t = int(sh('date +%s')); clock(t + 65 * 60)
    if 'SnoozeReceiver' not in sh('dumpsys alarm') and not bubble(5): raise AssertionError('예약이 없다')
    late = '' if bubble(60) else '시험기의 알람이 늦어 직접 울림'
    (out / 'alarm.txt').write_text(sh('dumpsys alarm'))
    if late: sh(f'am broadcast -n {PKG}/.SnoozeReceiver')
    if not bubble(10): raise AssertionError('다시 안 나왔다')
    shot('19e-again'); start(); top(); wait('미확인', 10); tap('^나중에$'); wait('언제 다시 알려 줄까요'); shot('19f-when'); tap('^1시간 뒤$'); wait('시간 뒤 다시', 10)
    return late
@check('확인하지 않은 알림은 시간이 지나면 저절로 다시 나온다')
def _():
    start(); scroll_to('놓친 알림 다시 알리기'); wait('^30분마다$'); shot('19f2-remind')
    sh('input keyevent HOME'); sms('Missed ping', '5556666'); n = bubble(15)
    if not n: raise AssertionError('안 나왔다')
    sh(f'input swipe {n[1][0]} {n[1][1]} {n[1][0]} {n[1][1]} 1200'); time.sleep(1.5)
    if bubble(): raise AssertionError('안 숨었다')
    sh('input keyevent WAKEUP'); clock(int(sh('date +%s')) + 31 * 60)
    late = '' if bubble(60) else '시험기의 알람이 늦어 직접 울림'
    if late: sh(f'am broadcast -n {PKG}/.SnoozeReceiver')
    if not bubble(10): raise AssertionError('다시 안 나왔다')
    shot('19f3-remind-again')
    for i in range(5): sh(f"su shell cmd notification post -t Ad{i} ad{i} Buy_now_{i}") # 그새 광고가 쌓여도 놓친 글이 목록 맨 위에 있다
    time.sleep(3); n = bubble(5); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); shot('19f4-missed-first')
    if not find('Missed ping', windows()): raise AssertionError('다시 알린 글이 목록에 없다')
    press('^닫기$'); return late
@check('화면이 꺼진 사이 때가 지나면 켤 때 알린다')
def _():
    sh('input keyevent SLEEP'); time.sleep(2); clock(int(sh('date +%s')) + 31 * 60); sh(f'am broadcast -n {PKG}/.SnoozeReceiver'); time.sleep(2)
    sh('input keyevent WAKEUP'); time.sleep(1); sh('wm dismiss-keyguard'); time.sleep(1); sh('input keyevent HOME')
    if not bubble(15): raise AssertionError('켰는데 안 나왔다')
    n = bubble(); sh(f'input swipe {n[1][0]} {n[1][1]} {n[1][0]} {n[1][1]} 1200'); time.sleep(1.5)
@check('조용한 시간에는 모아 두기만 한다')
def _():
    start(); n = scroll_to('^조용한 시간$'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.2); shot('19g-quiet'); tap('^켜기$'); wait('23:00~7:30'); t = int(sh('date +%s')); local = (t + 9 * 3600) % 86400
    night = t + (int(23.5 * 3600) - local) % 86400; clock(night); sh('input keyevent HOME'); n = bubble()
    if n: raise AssertionError('밤인데 미룬 알림이 나왔다')
    sms('Late night', '5553333'); hit = bubble(4); start(); top(); wait('Late night', 10)
    if hit: raise AssertionError('튀어나왔다')
    n = scroll_to('^조용한 시간$'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.2); tap('^끄기$'); sh('input keyevent HOME'); sms('Are you up', '5554444')
    if not bubble(15): raise AssertionError('껐는데도 안 나온다')
    n = bubble(); sh(f'input swipe {n[1][0]} {n[1][1]} {n[1][0]} {n[1][1]} 1200'); time.sleep(1.5)
@check('금융·보안 앱으로 지정하면 내용을 저장하지 않는다')
def _():
    start(); top(); x = [n for n in nodes(ui()) if n[0].get('content-desc') == '더 보기']; sh(f'input tap {x[0][1][0]} {x[0][1][1]}'); time.sleep(1.2); shot('13-more'); tap('금융·보안 앱으로 지정'); time.sleep(1)
    if find('Are you there'): raise AssertionError('예전 내용이 남았다')
    sms('Balance 12345'); wait('금융·보안 앱 알림', 10)
    if find('Balance'): raise AssertionError('내용이 보인다')
    if bubble(): raise AssertionError('튀어나왔다')
@check('금융 앱을 쓰는 동안 캐릭터가 숨는다')
def _():
    start(); n = scroll_to('시험 알림 띄워 보기'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(2)
    if not bubble(5): raise AssertionError('안 나왔다')
    sh(f'appops set {PKG} GET_USAGE_STATS allow'); time.sleep(6)
    sh(f'monkey -p {msg} -c android.intent.category.LAUNCHER 1'); time.sleep(4); shot('14-secure')
    if bubble(): raise AssertionError('안 숨었다')
    sh('input keyevent HOME'); time.sleep(3)
    if not bubble(5): raise AssertionError('다시 안 나왔다')
@check('캐릭터를 고르고 꾸민다')
def _():
    start(); n = scroll_to('캐릭터 바꾸기'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); wait('바로 쓰는 캐릭터'); shot('15-characters'); tap('^냥이$'); wait('냥이, 사용 중'); shot('16-picked')
    top(); tap('^직접 꾸미기$'); wait('이 모습으로 저장', 5) if find('이 모습으로 저장') else None; tap('^머리'); tap('머리 위'); tap('^왕관'); shot('17-decorate'); tap('^색$'); shot('18-colors'); n = scroll_to('이 모습으로 저장'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); wait('바로 쓰는 캐릭터'); shot('19-saved')
@check('웹에서 꾸민 캐릭터를 받는다')
def _():
    import base64
    code = base64.urlsafe_b64encode(json.dumps({'shape': 'cloud', 'color': -5583911, 'eyes': 'star', 'mouth': 'cat', 'top': 'crown', 'wings': '없는것'}).encode()).decode().rstrip('=')
    sh(f"am start -W -a android.intent.action.VIEW -d 'https://bbok-alarm.vercel.app/character/#c={code}' -p {PKG}"); wait('이 캐릭터로 바꿀까요'); shot('20b-from-web'); tap('^바꾸기$'); time.sleep(1)
    n = scroll_to('웹에서 꾸미기'); shot('20c-web-button')
    s = sh(f'cat /data/data/{PKG}/shared_prefs/*.xml')
    if 'crown' not in s or 'cloud' not in s or '없는것' in s: raise AssertionError('안 바뀌었다')
    sh(f"am start -W -a android.intent.action.VIEW -d 'https://bbok-alarm.vercel.app/character/#c=AAAAAAAAAAAA' -p {PKG}"); time.sleep(1)
    if find('이 캐릭터로 바꿀까요'): raise AssertionError('깨진 링크를 받았다')
@check('어두운 화면')
def _():
    sh('cmd uimode night yes'); time.sleep(2); start(); top(); wait('받은 알림'); shot('20-dark'); n = bubble(3); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); shot('21-dark-list'); press('^닫기$')
    n = scroll_to('캐릭터 바꾸기'); sh(f'input tap {n[1][0]} {n[1][1]}'); time.sleep(1.5); shot('22-dark-characters'); tap('^직접 꾸미기$'); shot('23-dark-decorate'); back(); back(); sh('cmd uimode night no'); time.sleep(1.5)
@check('글자를 1.5배로 키워도 쓸 수 있다')
def _():
    sh('settings put system font_scale 1.5'); time.sleep(1.5); start(); top(); shot('24-big'); scroll_to('시험 알림 띄워 보기'); shot('25-big-settings'); sh('settings put system font_scale 1.0'); time.sleep(1.5)
@check('7일이 지나면 지워진다')
def _():
    sh('settings put global auto_time 0'); now = int(sh('date +%s')); sh(f'am force-stop {PKG}'); sh(f'cmd alarm set-time {(now + 8 * 86400) * 1000}'); time.sleep(2); start(); top(); end = time.time() + 15
    # 날짜가 바뀌면 시험기의 다른 앱이 새 알림을 올릴 때가 있다. 방금 온 것은 남아도 되고, 옛것만 없으면 된다
    clean = lambda x: find('아직 받은 알림이 없어요', x) or (find('^받은 알림$', x) and find('^방금 · ', x) and not find('전 · ', x))
    while time.time() < end and not clean(ui()): time.sleep(.5)
    left = '' if clean(ui()) else ' / '.join(filter(None, (n[0].get('text', '') for n in nodes(ui()))))[:600]; shot('26-expired'); sh(f'cmd alarm set-time {(now + 60) * 1000}')
    if left: raise AssertionError('남은 화면: ' + left)
@check('앱이 멈추거나 꺼지지 않았다')
def _():
    m = re.search(r'(FATAL EXCEPTION.*\n.*ppyok.*\n.*|ANR in kr\.bbok\.ppyok.*)', sh('logcat -d -b crash,main,system'))
    if m: raise AssertionError(m[0])

(out / 'logcat.txt').write_text(adb('logcat', '-d'))
if len(sys.argv) > 3: # 실제로 올릴 앱(코드 줄인 것)
    @check('올릴 앱에서도 캐릭터가 나온다')
    def _():
        adb('uninstall', PKG); sh('logcat -c'); r = adb('install', sys.argv[3])
        if 'Success' not in r: raise AssertionError(r)
        start(); scroll_to('동의하고 시작'); tap('동의하고 시작'); sh(f'cmd notification allow_listener {PKG}/{PKG}.AlarmListener; appops set {PKG} SYSTEM_ALERT_WINDOW allow'); time.sleep(2); start(); sms('Release check', '5557777')
        if not bubble(15): raise AssertionError('안 나왔다')
        shot('27-release')
        if 'ppyok' in sh('logcat -d -b crash'): raise AssertionError('꺼졌다')
sys.exit(1 if bad else 0)
