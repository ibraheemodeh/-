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
              board:rect('boardWrap'),toolbar:rect('sortTool'),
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
            assert state["board"]["left"]!=state["terminal"]["left"],(width,state)
        assert state["buses"]==3,state
        page.screenshot(path=str(OUT/f"arcade_{width}.png"),full_page=True)
        if width in (320,390,1180):
            page.locator("#extrasToggle").click()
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
            assert not page.evaluate("document.documentElement.scrollWidth>innerWidth")
            # Roof directions belong to the vehicle art in both display modes.
            assert page.locator("#board .bus .roof-direction").count()==page.locator("#board .bus").count()
            assert page.locator("#board .bus .roof-direction[data-direction]").count()>20
            page.screenshot(path=str(OUT/"arcade_390_mixed.png"),full_page=True)
            page.locator("#viewQuick").click()
            assert page.evaluate("viewMode")=="flat"
            assert page.locator("#board .bus .roof-direction").count()==page.locator("#board .bus").count()
            page.screenshot(path=str(OUT/"vehicle_roof_390_2d.png"),full_page=True)
            page.locator("#viewQuick").click()
            assert page.evaluate("viewMode")=="3d"
            # A blocked move is a physical bump-return, not a spent turn.
            page.evaluate("""() => {
              for(let i=0;i<15&&!remaining.some(b=>!clearExit(b));i++)start(i);
              const b=remaining.find(b=>!clearExit(b));
              if(!b)throw Error('No obstructed bus in test stages');
              const button=[...document.querySelectorAll('#board .bus')]
                .find(el=>el.dataset.busId===b[0]);
              window.__collisionBusId=b[0];
              dispatch(b,button);
            }""")
            assert page.evaluate("moves")==0
            assert page.evaluate("remaining.some(b=>b[0]===window.__collisionBusId)")
            assert page.locator("#board .bus.blocked").count()==1
            page.screenshot(path=str(OUT/"bus_blocked_impact.png"),full_page=True)
            page.wait_for_timeout(1000)
            assert page.evaluate("moves")==0
            assert page.evaluate("remaining.some(b=>b[0]===window.__collisionBusId)")
            # A free bus drives along the peripheral street to a reserved bay.
            page.evaluate("""() => {
              const b=remaining.find(clearExit);
              if(!b)throw Error('No clear bus to dispatch');
              const button=[...document.querySelectorAll('#board .bus')]
                .find(el=>el.dataset.busId===b[0]);
              dispatch(b,button);
            }""")
            assert page.evaluate("moving") is True
            assert page.locator(".travel-bus").count()==1
            page.wait_for_timeout(470)
            page.screenshot(path=str(OUT/"bus_street_journey.png"),full_page=True)
            page.wait_for_timeout(1550)
            assert page.evaluate("moves")==1
            assert page.evaluate("moving") is False
            assert page.locator(".travel-bus").count()==0
        assert not errors,(width,errors)
        print("PASS",width,"arcade composition, no overflow, levels and layout toggle")
        page.close()
    browser.close()
