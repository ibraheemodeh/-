"""Optional browser smoke QA for Traffic Twist (no network required).

Install:
  python -m pip install playwright
  python -m playwright install chromium
Run:
  python qa/browser_smoke.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/"index.html").read_text(encoding="utf-8")
OUTPUT=ROOT/"qa"/"screenshots"
OUTPUT.mkdir(parents=True,exist_ok=True)

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(headless=True)
    for width,height in [(320,720),(390,844),(1180,830)]:
        page=browser.new_page(viewport={"width":width,"height":height},device_scale_factor=1)
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.set_content(HTML)
        page.evaluate("start(60)")
        page.wait_for_timeout(200)
        status=page.evaluate("""() => ({
            count:remaining.length,
            active:document.getElementById('boardWrap').classList.contains('webgl-active'),
            overflow:document.documentElement.scrollWidth>innerWidth
        })""")
        assert status["count"]==30 and not status["overflow"],status
        page.locator("#boardWrap").screenshot(path=str(OUTPUT/f"board_{width}.png"))
        page.locator("#busPickToggle").click()
        assert page.locator("#busPicker .pick-bus").count()==30
        page.locator("#busPicker .pick-bus:not(.blocked)").first.click()
        page.wait_for_timeout(1050)
        assert page.evaluate("remaining.length")==29
        # Unlock the three extra parking bays with earned coins only.
        page.evaluate("coins=150;saveMeta();render()")
        page.locator("#slotTool").click()
        assert page.evaluate("bayLimit")==5
        for expected in [6,7]:
            page.evaluate("unlockParkingBay()")
            page.locator("#modalAction").click()
            assert page.evaluate("bayLimit")==expected
        assert page.evaluate("coins")==65
        page.locator("#viewQuick").click()
        assert page.evaluate("viewMode")=="flat"
        page.locator("#viewQuick").click()
        assert page.evaluate("viewMode")=="3d"
        assert not errors,errors
        print(f"PASS: {width}px 3D/2D, 30-bus selection, no overflow or JS errors")
        page.close()

    page=browser.new_page(viewport={"width":390,"height":844})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.set_content(HTML)
    page.evaluate("start(0)")
    clicks=0
    for _ in range(30):
        state=page.evaluate("""() => ({phase,remaining:remaining.length,moving})""")
        if state["phase"]=="won":
            break
        if not state["moving"] and state["remaining"]:
            pick=page.evaluate("""() => {
                const id=winningPath()?.[0],bus=remaining.find(b=>b[0]===id);
                if(!bus)return null;
                const w=trafficWorld3D;w.camera();
                const [x,,z]=w.coordinates(bus),p=w.projection(x,.81,z);
                const r=w.canvas.getBoundingClientRect();
                return {x:p[0]+r.left,y:p[1]+r.top};
            }""")
            if pick:
                page.mouse.click(pick["x"],pick["y"])
                clicks+=1
        page.wait_for_timeout(900)
    result=page.evaluate("""() => ({phase,remaining:remaining.length,parked:parked.length,waiting:waiting.length,coins})""")
    assert result["phase"]=="won" and result["remaining"]==0 and result["coins"]==20,(result,errors)
    assert clicks==3,(clicks,result)
    assert not errors,errors
    print("PASS: Level 1 completed through 3 real 3D canvas taps and earned 20 coins")
    page.close()
    browser.close()
