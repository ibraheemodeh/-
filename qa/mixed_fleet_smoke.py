"""Browser QA for the mixed 6/16/24-seat fleet and timed tunnel puzzles.

python -m pip install playwright
python -m playwright install chromium
python qa/mixed_fleet_smoke.py

Test results are printed; screenshots saved to qa/screenshots/.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
html = (root / "index.html").read_text(encoding="utf-8")
shots = root / "qa" / "screenshots"
shots.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width, height in [(320, 720), (390, 844), (1180, 820)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        failures = []
        page.on("pageerror", lambda error: failures.append(str(error)))
        page.route("https://traffic-twist.local/", lambda route: route.fulfill(body=html, content_type="text/html"))
        page.goto("https://traffic-twist.local/")
        page.evaluate("unlocked=79;saveMeta();start(72)")
        assert page.evaluate("remaining.length+tunnelPending.length")==len(page.evaluate("LEVELS[72].buses"))
        assert page.evaluate("tunnelPending.length")==2
        assert page.locator(".bus .seat-badge").count()>0
        assert not page.evaluate("document.documentElement.scrollWidth > innerWidth")
        page.screenshot(path=str(shots / ("mixed_fleet_" + str(width) + ".png")), full_page=True)
        if width==390:
            pick=page.evaluate("""() => {
                const id=winningPath()?.[0], bus=remaining.find(b=>b[0]===id);
                if(!bus)return null;
                const scene=trafficWorld3D;scene.camera();
                const [x,,z]=scene.coordinates(bus),[sx,sy]=scene.projection(x,.81,z);
                const rect=scene.canvas.getBoundingClientRect();
                return {x:rect.left+sx,y:rect.top+sy};
            }""")
            assert pick is not None
            page.mouse.click(pick["x"],pick["y"])
            page.wait_for_timeout(1250)
            assert page.evaluate("tunnelPending.length")==0
            assert page.evaluate("moves")==1
            assert page.evaluate("remaining.length")==len(page.evaluate("LEVELS[72].buses"))-1
            assert not failures, failures
            page.reload()
            assert page.evaluate("stage")==72
            assert page.evaluate("tunnelPending.length")==0
            page.evaluate("start(76)")
            assert page.evaluate("timeLeftMs")==210000
            assert page.locator("#timerBadge").is_visible()
            page.evaluate("lastClockTick=Date.now()-12000;tickEmergencyClock(Date.now());saveRun()")
            assert 197000<=page.evaluate("timeLeftMs")<=198000
            page.reload()
            assert page.evaluate("stage")==76
            assert 196000<=page.evaluate("timeLeftMs")<=198000
            page.evaluate("lastClockTick=Date.now()-220000;tickEmergencyClock(Date.now())")
            assert page.evaluate("phase")=="lost"
            assert "انتهى الوقت" in page.locator("#modalTitle").inner_text()
        assert not failures, failures
        print(f"PASS {width}px: 3D fleet, seats, tunnel; timed stage and resume at 390px")
        page.close()
    browser.close()
