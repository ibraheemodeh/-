"""Browser validation of Traffic Twist arcade UI. Requires Playwright Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/"index.html").read_text(encoding="utf-8")
OUT=ROOT/"qa"/"arcade_screenshots"
OUT.mkdir(parents=True,exist_ok=True)

with sync_playwright() as browser_api:
    browser=browser_api.chromium.launch(headless=True)
    for width,height in [(320,720),(390,844),(430,932),(768,1024),(1180,830)]:
        page=browser.new_page(viewport={"width":width,"height":height},device_scale_factor=1)
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.set_content(HTML)
        page.wait_for_timeout(200)
        state=page.evaluate("""() => {
            const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();
              return {top:r.top,left:r.left,width:r.width,height:r.height};};
            return {layout:document.body.dataset.layout,
              overflow:document.documentElement.scrollWidth>innerWidth,
              terminal:rect('passengerArc'),bays:rect('bays'),
              board:rect('boardWrap'),toolbar:rect('feverShop'),
              buses:remaining.length,levels:LEVELS.length};
        }""")
        assert state["layout"]=="arcade" and state["levels"]==80,state
        assert not state["overflow"],(width,state)
        assert state["terminal"]["top"]<state["bays"]["top"],(width,state)
        assert state["board"]["width"]>250,(width,state)
        if width<950:
            assert state["bays"]["top"]<state["board"]["top"],(width,state)
            assert state["toolbar"]["top"]>state["board"]["top"],(width,state)
        else:
            assert state["bays"]["top"]<state["board"]["top"],(width,state)
        assert state["buses"]==3,state
        assert page.locator(".fever-rider").count()==48
        assert page.evaluate("document.body.dataset.design")=="fever"
        page.screenshot(path=str(OUT/f"arcade_{width}.png"),full_page=True)
        if width in (320,390,1180):
            # Real Pause → Settings → More, available on every viewport.
            page.locator("#feverPause").click()
            assert page.evaluate("manualPause")
            page.locator("#modalSecondary").click()
            assert not page.evaluate("manualPause")
            if width<661:
                page.locator("#compactMore").click()
            page.locator("#layoutToggle").click()
            assert page.evaluate("document.body.dataset.layout")=="classic"
            assert page.evaluate("remaining.length")==3
            page.locator("#layoutToggle").click()
            assert page.evaluate("document.body.dataset.layout")=="arcade"
            assert page.evaluate("remaining.length")==3
        if width==390:
            page.evaluate("start(72)")
            assert page.evaluate("tunnelPending.length")==2
            assert page.locator("#board .bus").count()>20
            assert page.locator(".fever-rider").count()==210 # capped sprites for mobile performance
            assert not page.evaluate("document.documentElement.scrollWidth>innerWidth")
            # Roof directions belong to the vehicle art in both display modes.
            assert page.locator("#board .bus .roof-direction").count()==page.locator("#board .bus").count()
            assert page.locator("#board .bus .roof-direction[data-direction]").count()>20
            page.screenshot(path=str(OUT/"arcade_390_mixed.png"),full_page=True)
            initial=page.evaluate("viewMode")
            # Mode switching remains available from mobile Settings, not a hidden toolbar.
            page.locator("#feverPause").click()
            page.locator("#modalSecondary").click()
            page.locator("#compactMode").click()
            assert page.evaluate("viewMode")!=initial
            page.locator("#feverPause").click()
            page.locator("#modalSecondary").click()
            page.locator("#compactMode").click()
            assert page.evaluate("viewMode")==initial
            assert page.locator("#board .bus .roof-direction").count()==page.locator("#board .bus").count()
            # Real pause freezes a 210-second emergency clock (stage 77).
            page.evaluate("start(76)")
            assert page.locator("#timerBadge").is_visible(), "Timed stages need a visible countdown"
            assert page.evaluate("timeLeftMs")>0
            page.locator("#feverPause").click()
            assert page.evaluate("manualPause")
            before=page.evaluate("timeLeftMs")
            page.evaluate("tickEmergencyClock(Date.now()+12000)")
            assert page.evaluate("timeLeftMs")==before
            page.locator("#modalAction").click()
            assert not page.evaluate("manualPause")
            page.evaluate("start(72)")
            page.screenshot(path=str(OUT/"vehicle_roof_390_2d.png"),full_page=True)
            # A blocked impact returns to the exact puzzle cell without spending a move.
            page.evaluate("""() => {const b=remaining.find(b=>!clearExit(b));if(!b)throw Error('Missing blocker');
              window.__blockedId=b[0];dispatch(b,[...document.querySelectorAll('#board .bus')]
                .find(el=>el.dataset.busId===b[0]));}""")
            assert page.evaluate("moves")==0
            page.wait_for_timeout(1050)
            assert page.evaluate("moves")==0
            assert page.evaluate("remaining.some(b=>b[0]===window.__blockedId)")
            # A clear vehicle takes the street rather than teleporting to parking.
            page.evaluate("""() => {const b=remaining.find(clearExit);if(!b)throw Error('Missing exit');
              dispatch(b,[...document.querySelectorAll('#board .bus')]
                .find(el=>el.dataset.busId===b[0]));}""")
            assert page.evaluate("moving")
            assert page.locator(".travel-bus").count()==1
            page.wait_for_timeout(1950)
            assert page.evaluate("moves")==1
            assert not page.evaluate("moving")
        assert not errors,(width,errors)
        print("PASS",width,"arcade composition, no overflow, levels and layout toggle")
        page.close()
    browser.close()
