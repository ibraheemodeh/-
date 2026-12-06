"""Real browser smoke QA of stages 73 and 77, including a page-reload simulation.

Requirements:
    pip install playwright
    python -m playwright install chromium
Run:
    python qa/mixed_fleet_smoke.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
html=(root/"index.html").read_text(encoding="utf-8")
screenshots=root/"qa"/"screenshots"
screenshots.mkdir(parents=True,exist_ok=True)

def game_page(browser,width,height,store=None):
    page=browser.new_page(viewport={"width":width,"height":height},device_scale_factor=1)
    # An in-memory storage shim permits fully offline set_content / about:blank
    # testing even in restricted browsers that disallow file URLs.
    page.evaluate("""(saved)=>{
        window.__qaStore={...saved};
        Object.defineProperty(window,"localStorage",{configurable:true,value:{
            getItem:k=>window.__qaStore[k]??null,
            setItem:(k,v)=>window.__qaStore[k]=String(v),
            removeItem:k=>delete window.__qaStore[k]
        }});
    }""",store or {})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.set_content(html,wait_until="load")
    return page,errors

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width,height in [(320,720),(390,844),(1180,820)]:
        page,errors=game_page(browser,width,height)
        page.evaluate("unlocked=79;saveMeta();start(72)")
        state=page.evaluate("""() => ({
            shown:remaining.length,hidden:tunnelPending.length,
            expected:LEVELS[72].buses.length,
            seats:[...new Set(LEVELS[72].buses.map(b=>b[6]))],
            overflow:document.documentElement.scrollWidth>innerWidth
        })""")
        assert state["hidden"]==2 and state["shown"]==state["expected"]-2,state
        assert sorted(state["seats"])==[6,16,24]
        assert not state["overflow"]
        page.screenshot(path=str(screenshots/f"mixed_fleet_{width}.png"),full_page=True)
        if width==390:
            point=page.evaluate("""() => {
                const id=winningPath()?.[0],bus=remaining.find(b=>b[0]===id);
                if(!bus)return null;
                const scene=trafficWorld3D;scene.camera();
                const [x,,z]=scene.coordinates(bus),[sx,sy]=scene.projection(x,.81,z);
                const rect=scene.canvas.getBoundingClientRect();
                return {x:rect.left+sx,y:rect.top+sy};
            }""")
            assert point is not None
            page.mouse.click(point["x"],point["y"])
            page.wait_for_timeout(1250)
            assert page.evaluate("moves")==1
            assert page.evaluate("tunnelPending.length")==0
            assert page.evaluate("remaining.length")==state["expected"]-1

            saved=page.evaluate("window.__qaStore")
            page.close()
            page,errors=game_page(browser,width,height,saved)
            assert page.evaluate("stage")==72
            assert page.evaluate("moves")==1
            page.evaluate("start(76)")
            assert page.evaluate("timeLeftMs")==210000
            page.evaluate("lastClockTick=Date.now()-12000;tickEmergencyClock(Date.now());saveRun()")
            saved=page.evaluate("window.__qaStore")
            page.close()
            page,errors=game_page(browser,width,height,saved)
            assert page.evaluate("stage")==76
            assert 196000<=page.evaluate("timeLeftMs")<=198000
            page.evaluate("lastClockTick=Date.now()-220000;tickEmergencyClock(Date.now())")
            assert page.evaluate("phase")=="lost"
        assert not errors,errors
        print(f"PASS: {width}px fleet geometry, true tunnel spawn and emergency save/timeout")
        page.close()
    browser.close()
