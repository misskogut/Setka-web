(() => {
  "use strict";
  const C=window.SetkaStandaloneV34,Setka=window.SetkaApp;
  if(!C||!Setka)return;

  // Participant-facing UI only. Research telemetry keeps recording in the background,
  // but raw events, phases, config hashes, replay internals and developer labels never
  // appear here.
  const original={
    showToday:C.showToday,
    showMe:C.showMe,
    showNotes:C.showNotes,
    showSessions:C.showSessions,
    showPhysio:C.showPhysio,
    showSessionDetail:C.showSessionDetail
  };
  const esc=C.esc,dt=C.dt,fmt=C.fmt;
  const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const intentLabel=k=>C.INTENTS.find(x=>x[0]===k)?.[1]||"Сессия";
  const face=v=>C.FACES.find(x=>x[0]===Number(v))?.[1]||"—";

  const style=document.createElement("style");
  style.textContent=`

    .st-day-page{display:grid;gap:11px;min-width:0}.st-day-page .st-day-card{background:#151517;border:1px solid #29292b;border-radius:19px;padding:13px;min-width:0}.st-day-card h3{font-size:14px;font-weight:650;margin:0 0 11px;color:#f0f0f0}.st-day-month,.st-day-datehead{display:flex;align-items:center;justify-content:space-between;gap:10px}.st-day-month b{font-size:13px;text-transform:capitalize}.st-day-month button,.st-day-datehead button{border:0;background:#252528;color:#ddd;border-radius:12px;min-width:36px;min-height:36px;font-size:16px}.st-day-month button:disabled{opacity:.28}.st-day-datehead h2{margin:4px 0;font-size:21px}.st-day-datehead button{font-size:11px;padding:0 12px}.st-day-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px 3px;text-align:center;margin-top:9px}.st-day-grid>span{color:#aaa;font-size:10px;padding:3px 0}.st-day-date{background:none;border:0;color:#aaa;display:grid;justify-items:center;gap:3px;padding:3px 0;font-size:10px;min-width:0}.st-day-date:disabled{opacity:.38}.st-day-orbit{display:grid;place-items:center;border-radius:50%;width:min(100%,32px);aspect-ratio:1;background:#2d2d31;color:#c3aae9}.st-day-orbit svg{width:100%;height:100%}.st-day-date.played .st-day-orbit{background:#40354e}.st-day-date.selected .st-day-orbit{outline:1px solid #dbc8f7;outline-offset:2px}.st-day-date.selected{color:#eadbff}.st-day-small{color:#a0a0a4;font-size:11px;line-height:1.45;margin:9px 0 0}.st-day-moods{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.st-day-moods button{min-width:0;min-height:42px;border:1px solid transparent;border-radius:50%;aspect-ratio:1;background:#252527;font-size:23px;padding:0;filter:grayscale(.65)}.st-day-moods button.chosen{border-color:#c3aae9;background:#493d5e;filter:none}.st-day-moods button:disabled{opacity:.65}.st-day-page .st-day-action{margin:0!important;min-height:0;padding:11px 12px;border-radius:15px}.st-day-page .st-day-action b{font-size:14px}.st-day-page .st-day-action span{font-size:11px}.st-day-page .st-day-action.primary{background:#eae2f7;color:#17121d;border:0}.st-day-page .st-day-action.primary b,.st-day-page .st-day-action.primary span{color:#21192d}.st-day-card .st-day-action{margin-top:7px!important;background:#202023;border:0}.st-day-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.st-day-stats b{display:block;font-size:20px;color:#dfc8ff;white-space:nowrap}.st-day-stats span{font-size:10px;color:#aaa;display:block;margin-top:5px}.st-day-tags{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.st-day-tags button{display:grid;place-items:center;gap:5px;min-width:0;min-height:59px;background:#232326;border:1px solid transparent;color:#aaa;border-radius:12px;padding:6px 1px;font-size:10px;overflow-wrap:anywhere}.st-day-tags button.chosen{background:#3d344a;border-color:#6c5a83;color:#e5d2ff}.st-day-tags svg{width:21px;height:21px}.st-day-entry{display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;background:none;border:0;border-top:1px solid #303034;color:#eee;padding:10px 0;font:inherit}.st-day-entry time{color:#a5a5aa;font-size:10px;flex:none;padding-top:2px}.st-day-entry div{min-width:0}.st-day-entry b,.st-day-entry span{display:block;overflow-wrap:anywhere}.st-day-entry b{font-size:12px;font-weight:550}.st-day-entry span{font-size:10px;color:#aaa;margin-top:4px}
    .st-day-calendar{padding:0 2px 7px}.st-day-calendar .st-day-month{color:#a8a8aa;font-size:12px;gap:5px}.st-day-calendar .st-day-toggle{font-size:12px;background:none;color:#b9b9bb;padding:0 6px;text-transform:capitalize}.st-day-month-nav{display:flex;justify-content:space-between;align-items:center;font-size:12px}.st-day-month-nav button,.st-day-return{border:0;background:#252528;color:#ddd;border-radius:10px;padding:7px 12px}.st-day-calendar .st-day-orbit{width:min(100%,35px);border:1px solid #414145;background:#1d1d20}.st-day-calendar .st-day-date.played .st-day-orbit{background:#51416a;color:#e5d3ff}.st-day-calendar .st-day-date.selected .st-day-orbit{outline:1px solid #cbb5ec;outline-offset:1px}.st-day-calendar .st-day-grid{gap:4px 3px}.st-day-card h3{display:flex;align-items:center;justify-content:space-between;gap:5px}.st-day-plus{width:32px;height:32px;flex:none;border:1px solid #45454b;border-radius:50%;color:#dcc6f4;background:#29252e;font-size:21px;line-height:1}.st-day-quick{display:flex;gap:6px;flex-wrap:wrap}.st-day-chip{min-height:36px;max-width:100%;border:1px solid #3a3a40;border-radius:12px;background:#242428;color:#d4d4da;padding:5px 10px;font-size:12px;overflow-wrap:anywhere}.st-day-chip.chosen{background:#453951;border-color:#8c76a8;color:#f0dfff}.st-day-inline{margin-top:10px;padding:10px;background:#202025;border-radius:12px;display:grid;gap:8px}.st-day-inline>b{font-size:13px}.st-day-inline>span{font-size:11px;color:#aaa}.st-day-scale{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}.st-day-scale .st-day-chip{padding:0;min-height:34px}.st-day-custom{display:flex;gap:6px}.st-day-custom input{min-width:0;flex:1;background:#101013;color:#eee;border:1px solid #46464c;border-radius:10px;padding:7px;font-size:16px}.st-day-custom button{background:#ded1f0;color:#16111d;border:0;border-radius:10px;padding:0 8px;font-size:11px}.st-day-page .st-day-stats b{color:#fff}.st-day-page .st-day-action.primary{background:#f4f4f4}.st-day-page .st-day-action.primary b,.st-day-page .st-day-action.primary span{color:#171717}
    .st-day-state-icon{display:inline-flex;vertical-align:middle;margin-right:5px}.st-day-state-icon svg{width:15px;height:15px}.st-day-quick .st-day-chip{white-space:normal;text-align:left}
    .st-day-mood-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}.st-day-mood-actions .st-day-small{margin:0}.st-day-mood-save{background:#dfd0f1;color:#20172a;border-color:#dfd0f1;min-width:88px;font-weight:600}.st-day-mood-save:disabled{background:#252529;border-color:#333;color:#85858b}.st-journal-entry{gap:7px;align-items:flex-start;padding:9px 0}.st-journal-entry time{min-width:33px;padding-top:5px}.st-journal-icon{flex:none;width:26px;height:26px;background:#25222d;color:#c7b5e3;border-radius:9px;display:grid;place-items:center}.st-journal-icon svg{width:16px;height:16px}.st-journal-entry>div{flex:1;min-width:0}.st-journal-legacy{font-size:11px;color:#b8aacc;margin-top:5px}.st-journal-legacy summary{cursor:pointer}.st-journal-legacy p{margin:5px 0;color:#a5a5ab}.st-journal-more{width:100%;margin-top:10px}.st-journal-page .st-day-quick{margin-bottom:4px}
    /* SETKA: monochrome until a real selection or recorded value. */
    .st-day-page{gap:15px}.st-day-page .st-day-card{background:#111;border:1px solid #303030;border-radius:20px;padding:13px}.st-day-card h3{color:#eee}.st-day-page .st-day-plus{background:#191919;border-color:#424242;color:#ddd}.st-day-page .st-day-chip:not(.chosen):not(.st-day-mood-save){background:#1a1a1a;border-color:#333;color:#bdbdbd}.st-day-state-icon{color:#858585}.st-day-page .st-day-tags button:not(.chosen){background:#1a1a1a;color:#9c9c9c;border-color:#252525}.st-day-page .st-day-moods button{background:#1b1b1b;filter:grayscale(1);opacity:.76;border-color:#303030}.st-day-page .st-day-moods button.chosen{filter:none;opacity:1;background:#493d5e;border-color:#c3aae9}.st-day-page .st-day-moods button:disabled:not(.chosen){opacity:.48}.st-day-page .st-day-mood-save:disabled{background:#202020;border-color:#333;color:#858585}.st-day-page .st-day-custom button{background:#eee;color:#111}.st-day-page .st-day-inline{background:#191919}
    .st-day-calendar-track{display:block;position:relative;width:100%;padding-bottom:9px}.st-day-calendar-track .st-day-grid{width:100%;min-width:0;touch-action:pan-y;gap:4px 3px;user-select:none;-webkit-user-select:none}.st-day-swipe-hint{position:absolute;left:50%;bottom:-5px;transform:translateX(-50%);font-size:9px;line-height:10px;letter-spacing:2px;color:#666;pointer-events:none}.st-day-calendar .st-day-orbit{width:min(100%,35px);background:#1d1d20;border-color:#414145}.st-day-calendar .st-day-date.selected:not(.played) .st-day-orbit{outline:1px solid #ededed;outline-offset:1px}.st-day-calendar .st-day-date.selected:not(.played){color:#fff}.st-day-calendar .st-day-date.future:not(.selected){opacity:.46}
    body.setka-sheet-layout #st34Layer .st-day-page .st-day-launch-host>.st-day-action.primary,.st-day-page .st-day-launch-host>.st-day-action.primary{display:flex;align-items:center;justify-content:center;gap:11px;background:#fafafa!important;color:#090909!important;border:0!important;border-radius:999px!important;min-height:52px;height:auto;width:fit-content;max-width:100%;min-width:68%;justify-self:center;padding:12px 24px;box-shadow:0 4px 12px #0005;text-align:center;margin:3px 0 0!important}.st-day-page .st-day-launch-host>.st-day-action.primary b{font-size:15px;color:#111;line-height:1.25;white-space:normal}.st-day-page .st-day-launch-host>.st-day-action.primary .st-day-play{width:26px;height:26px;flex:none;border-radius:50%;display:grid;place-items:center;background:#141414;color:#fff;margin:0}.st-day-play svg{width:12px;height:12px;fill:currentColor;stroke:none}.st-day-page .st-day-launch-host>.st-day-action.primary:active{background:#dedede!important;transform:scale(.98)}.st-day-launch-hint{text-align:center;font-size:11px;color:#999;margin:-7px 0 2px;line-height:1.4}
    .st-day-counter{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:9px 0 8px;border-top:1px solid #2b2b2b;border-bottom:1px solid #2b2b2b;gap:0}.st-day-counter-cell{text-align:center;min-width:0;padding:4px 3px}.st-day-counter-cell+.st-day-counter-cell{border-left:1px solid #303030}.st-day-counter-cell>div{display:flex;align-items:center;justify-content:center;gap:5px}.st-day-counter-cell svg{width:14px;height:14px;color:#929292;flex:none}.st-day-counter-cell b{font-size:16px;font-weight:600;color:#ededed;white-space:nowrap;font-variant-numeric:tabular-nums}.st-day-counter-cell>span{display:block;font-size:10px;color:#999;margin-top:4px}.st-journal-icon{background:#222;color:#b7b7b7}
    .st-day-page{overflow-anchor:none}.st-day-calendar{overflow:hidden}.st-day-carousel{padding:0 7px;box-sizing:border-box}.st-day-carousel-viewport{width:100%;overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none;outline-offset:-2px;padding:3px 0 4px;box-sizing:border-box}.st-day-carousel-lane{width:185.714285714%;display:flex;align-items:center;transform:translate3d(-23.076923%,0,0);will-change:transform}.st-day-carousel-lane .st-day-date{flex:0 0 7.692307692%;width:7.692307692%;box-sizing:border-box;display:grid;grid-template-rows:15px 48px 20px;justify-items:center;align-items:center;gap:3px;padding:0;min-width:0;touch-action:pan-y}.st-day-weekday{font-size:10px;color:#999;white-space:nowrap}.st-day-orbit-slot{display:grid;place-items:center;width:100%;height:48px}.st-day-carousel-lane .st-day-orbit{width:min(75%,35px);transform:scale(var(--day-scale,1));transition:outline-color .15s,background .15s;outline:none!important}.st-day-carousel-lane .st-day-date.center-focus .st-day-orbit{outline:1px solid #ddd!important;outline-offset:1px}.st-day-carousel-lane .st-day-date.center-focus.played .st-day-orbit{outline-color:#d2bbed!important}.st-day-date-number{font-size:10px;font-variant-numeric:tabular-nums}.st-day-carousel-lane .st-day-date-number{font-size:14px;transform:scale(calc(.78 + var(--day-emphasis,0)*.22));font-weight:500;color:#aaa}.st-day-carousel-lane .st-day-date.center-focus .st-day-date-number{color:#fff;font-weight:700}.st-day-carousel-lane .st-day-date.center-focus .st-day-weekday{color:#eee}.st-day-carousel-lane .st-day-date.future:not(.center-focus){opacity:.5}.st-day-side-hint{position:absolute;top:50%;transform:translateY(-50%);font-size:9px;line-height:8px;color:#777;text-align:center;pointer-events:none;z-index:1}.st-day-side-hint.left{left:0}.st-day-side-hint.right{right:0}.st-day-month-grid .st-day-orbit-slot{height:35px}.st-day-month-grid .st-day-orbit{width:min(100%,32px)}.st-day-month-grid .st-day-date.selected .st-day-date-number{font-weight:700;font-size:12px}.st-day-page .st-day-month>span{min-height:34px;display:flex;align-items:center;white-space:nowrap;font-size:12px}
    body.setka-sheet-layout #st34Layer .st-day-page .st-day-launch-host>.st-day-action.primary,.st-day-page .st-day-launch-host>.st-day-action.primary{width:var(--day-launch-width,82%);box-sizing:border-box;min-width:0;min-height:52px;height:52px;padding:8px 12px}.st-day-page .st-day-launch-host>.st-day-action.primary b{font-size:14px}.st-day-page .st-day-launch-host>.st-day-action.primary.st-day-return-primary{background:#303030!important;color:#e4e4e4!important;box-shadow:none}.st-day-page .st-day-launch-host>.st-day-action.primary.st-day-return-primary b{color:#e4e4e4}.st-day-page .st-day-launch-host>.st-day-action.primary.st-day-return-primary .st-day-play{background:#454545;color:#e4e4e4}.st-day-return-primary .st-day-play svg{fill:none;stroke:currentColor;stroke-width:2}.st-day-launch-hint{min-height:16px;line-height:16px;white-space:nowrap;font-size:10px}.st-day-mood-actions{min-height:36px}.st-day-state-chip{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.st-day-state-score{display:inline-block;min-width:34px;text-align:right;font-variant-numeric:tabular-nums}.st-day-state-chip .st-day-state-icon{margin-right:0}.st-day-state-chip:disabled,.st-day-tags button:disabled{opacity:1}.st-day-page .st-day-card h3{min-height:32px}
    @media(prefers-reduced-motion:reduce){.st-day-carousel-lane,.st-day-carousel-lane .st-day-orbit{transition:none!important}}
    /* Day palette follows the selected mood, with the same restrained luminous
       borders used by the ALMA cycle card, without colored button fills. */
    .st-day-page{--day-accent:#929292;--day-accent-text:color-mix(in srgb,var(--day-accent) 85%,#fff);--day-tint:#1a1a1a;--day-outline:color-mix(in srgb,var(--day-accent) 84%,#343434)}
    .st-day-page.has-day-mood .st-day-card{border-color:color-mix(in srgb,var(--day-accent) 21%,#292929);transition:border-color .2s}
    .st-day-page .st-day-moods button.chosen,.st-day-page .st-day-chip.chosen,.st-day-page .st-day-tags button.chosen{background:var(--day-tint);border-color:var(--day-outline);color:var(--day-accent-text);box-shadow:0 0 12px color-mix(in srgb,var(--day-accent) 12%,transparent);transition:background .2s,border-color .2s,color .2s}
    .st-day-page .st-day-moods button.chosen{background:#1b1b1b;filter:none;opacity:1}
    .st-day-page .st-day-mood-save:not(:disabled){background:#202020;border-color:var(--day-outline);color:#fff}
    .st-day-page .st-day-chip.chosen,.st-day-page .st-day-tags button.chosen,.st-day-page .st-day-state-chip.chosen .st-day-state-score{color:#fff}.st-day-page .st-day-state-chip.chosen .st-day-state-icon,.st-day-page .st-day-tags button.chosen svg{color:var(--day-accent-text)}
    .st-day-page .st-day-plus[aria-expanded="true"]{background:#191919;border-color:var(--day-outline);color:var(--day-accent-text)}
    /* Static selection ring sits above the scrolling dates, never inside a tile. */
    .st-day-page .st-day-calendar .st-day-date{--date-accent:#eee}
    .st-day-page .st-day-calendar .st-day-date .st-day-orbit{background:#1b1b1b;border:1px solid #3c3c3c;box-sizing:border-box;color:var(--date-accent);overflow:hidden}
    .st-day-page .st-day-calendar .st-day-date .st-day-orbit,.st-day-page .st-day-calendar .st-day-date.has-footprint .st-day-orbit{border-color:transparent}
    .st-day-guide-glyph:has(.st-day-clock-frame){border-color:transparent}
    .st-day-page .st-day-carousel-lane .st-day-date.has-footprint .st-day-orbit svg .st-day-clock-frame{filter:none}
    .st-day-page .st-day-calendar .st-day-date.has-date-mood .st-day-date-number{color:color-mix(in srgb,var(--date-accent) 64%,#fff)}
    .st-day-page .st-day-carousel-lane .st-day-date .st-day-orbit{outline:none!important;box-shadow:none!important;transform:scale(var(--day-scale,1));width:var(--calendar-dot,34px);max-width:none;transition:none;transform-origin:center}
    .st-day-page .st-day-carousel-lane .st-day-date.center-focus .st-day-orbit,.st-day-page .st-day-carousel-lane .st-day-date.selected .st-day-orbit{outline:none!important;box-shadow:none!important}
    /* Same black active surface as moods, states and events. Blend by distance
       to the fixed central ring, not by the previously selected date. */
    .st-day-page .st-day-carousel-lane .st-day-date.center-focus .st-day-orbit{background:#080808}
    @supports(background:color-mix(in srgb,#080808 50%,#1b1b1b)){
      .st-day-page .st-day-carousel-lane .st-day-date .st-day-orbit,
      .st-day-page .st-day-carousel-lane .st-day-date.center-focus .st-day-orbit{background:color-mix(in srgb,#080808 calc(var(--day-emphasis,0)*100%),#1b1b1b)}
    }
    .st-day-page .st-day-carousel-lane .st-day-date.center-focus .st-day-date-number{color:var(--date-accent,#eee)}

    /* Full-bleed calendar only; other cards keep their existing margins. */
    .st-day-page .st-day-calendar:has(.st-day-carousel){overflow:visible;padding-left:0;padding-right:0;min-width:0}
    .st-day-page .st-day-calendar:has(.st-day-carousel) .st-day-month{padding:0 2px}
    .st-day-page .st-day-carousel{width:calc(100% + 20px);margin-inline:-10px;padding:0 0 9px;min-width:0;--calendar-dot:34px;--calendar-focus:64px}
    .st-day-carousel-viewport{position:relative;padding:4px 0 5px;overflow:hidden;isolation:isolate}
    .st-day-carousel-center{position:absolute;z-index:20;top:calc(24px + var(--calendar-half-slot,46px));left:50%;width:var(--calendar-focus);aspect-ratio:1;border:1.5px solid var(--calendar-frame,#d6e2ed);box-sizing:border-box;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;background:transparent;opacity:1;filter:none;mix-blend-mode:normal;transition:none}
    .st-day-carousel-lane{position:relative;z-index:0;isolation:isolate;width:100%;height:calc(var(--calendar-slot,92px) + 52px);transform:none!important;display:block;will-change:auto}.st-day-carousel-lane .st-day-date{position:absolute;top:0;left:50%;width:var(--day-hit-width,34px);grid-template-rows:15px var(--calendar-slot,92px) 27px;gap:5px;transform:translate3d(calc(-50% + var(--day-x,0px)),0,0);z-index:var(--day-z,0);visibility:var(--day-visible,visible)}
    .st-day-carousel-lane .st-day-orbit-slot{height:var(--calendar-slot,92px)}
    .st-day-carousel-lane .st-day-date-number{transform:scale(var(--day-number-scale,1));transform-origin:center;font-weight:500}
    .st-day-page .st-day-carousel-lane .st-day-date.has-footprint .st-day-orbit svg{filter:brightness(calc(1 + .32*var(--day-emphasis,0)))}

    /* Only the centered day and the large guide preview animate. */
    .st-day-orbit,.st-day-guide-glyph{--footprint-bg:#191919}
    .st-day-page .st-day-calendar .st-day-date .st-day-orbit{--footprint-bg:#1b1b1b}
    .st-day-page .st-day-carousel-lane .st-day-date.center-focus .st-day-orbit,.st-day-guide-date.is-focus .st-day-guide-glyph,.st-day-guide-demo .st-day-guide-glyph{--footprint-bg:#080808}
    @supports(background:color-mix(in srgb,#080808 50%,#1b1b1b)){
      .st-day-page .st-day-carousel-lane .st-day-date .st-day-orbit,
      .st-day-page .st-day-carousel-lane .st-day-date.center-focus .st-day-orbit{--footprint-bg:color-mix(in srgb,#080808 calc(var(--day-emphasis,0)*100%),#1b1b1b)}
    }
    .st-footprint-layer{transform-origin:0px 0px;transform-box:view-box}
    .st-day-zoom-overlay{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:hidden;touch-action:none;overscroll-behavior:contain;outline:none;cursor:zoom-out;-webkit-tap-highlight-color:transparent}
    .st-day-zoom-shade{position:absolute;inset:0;background:rgba(0,0,0,.88);pointer-events:none}
    .st-day-zoom-visual{position:fixed;left:50%;top:50%;width:min(80vw,70vh,520px);aspect-ratio:1;box-sizing:border-box;border-radius:50%;background:#080808;display:grid;place-items:center;overflow:visible;transform-origin:center;will-change:transform;pointer-events:none;--footprint-bg:#080808}
    .st-day-zoom-visual>svg{display:block;width:100%;height:100%;max-width:none;max-height:none}
    .st-day-zoom-visual>svg.st-day-zoom-details{position:absolute;inset:0;overflow:visible;pointer-events:none;opacity:0;transition:opacity .18s ease-out}
    .st-day-zoom-visual.is-detailed>svg.st-day-zoom-details{opacity:1}
    .st-day-zoom-hours text{fill:#b4b4b4;font:400 7.4px -apple-system,BlinkMacSystemFont,"SF Pro Text",Arial,sans-serif;font-variant-numeric:tabular-nums;text-anchor:middle;dominant-baseline:central}
    .st-day-zoom-hours path{stroke:#a0a0a0;stroke-width:.55;opacity:.45}
    .st-day-play-arc{pointer-events:none;stroke-linejoin:round;stroke-linecap:round}
    @media(prefers-reduced-motion:reduce){.st-day-zoom-visual>svg.st-day-zoom-details{transition:none}}
    .st-day-zoom-visual svg .st-day-mark-lit{filter:drop-shadow(0 0 1.5px currentColor)}
    .st-day-carousel-lane .center-focus .st-day-orbit{cursor:zoom-in}
    @keyframes st-footprint-turn{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    :is(.st-day-carousel-lane .center-focus .st-day-orbit,.st-day-guide-date.is-focus .st-day-guide-glyph,.st-day-guide-demo .st-day-guide-glyph,.st-day-zoom-visual) .st-footprint-layer{animation:st-footprint-turn var(--footprint-period,32s) linear infinite;animation-direction:var(--footprint-direction,normal)}
    #st34Layer:has(+ #st34InfoOverlay) .st-footprint-layer{animation-play-state:paused}
    @media(prefers-reduced-motion:reduce){.st-footprint-layer{animation:none!important}}
    .st-day-guide-styles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;min-width:0}
    .st-day-guide-style{display:grid;justify-items:center;align-content:start;gap:3px;min-width:0;background:#151515;border:1px solid #393939;border-radius:10px;padding:5px 2px;text-align:center;font-size:10px!important;line-height:1.2!important}
     .st-day-guide-style .st-day-guide-glyph{width:min(100%,38px);color:var(--guide-accent,#eee)}
    .st-day-guide-style[aria-pressed=true]{border-color:#fff!important;background:#080808}
    .st-day-guide-style>span:last-child{min-height:12px;overflow-wrap:anywhere}
    .st-day-guide-save{width:100%;border:0!important;background:#fafafa!important;border-radius:22px;padding:12px;color:#111!important;font-weight:650;min-height:44px}.st-day-guide-save:disabled{opacity:.7}
    .st-day-guide-save-status{font-size:11px;color:#999;text-align:center}
    .st-day-guide-demo .st-day-guide-glyph{background:#080808;outline:none;margin:6px;position:relative}.st-day-guide-demo .st-day-guide-glyph>svg{position:absolute;inset:0;width:100%;height:100%}.st-day-guide-demo [data-demo-body-host],.st-day-guide-demo [data-demo-clock-host]{position:absolute;inset:0;pointer-events:none}.st-day-guide-demo [data-demo-body-host] svg{width:100%;height:100%;display:block}.st-day-guide-demo [data-demo-clock-host] svg{width:100%;height:100%;display:block}

    .st-day-page .st-day-carousel-lane .st-day-orbit svg .st-day-mark-lit{filter:drop-shadow(0 0 calc(1.5px*var(--day-emphasis,0)) currentColor)}
    .st-day-page .st-day-moods.st-day-moods-history{display:flex;justify-content:center;align-items:center;gap:0}
    .st-day-page .st-day-moods-history button{width:64px;height:64px;min-height:64px;flex:none;opacity:1}
    .st-day-page .st-day-moods-history:empty{display:none}
    .st-day-page .st-day-history-mood .st-day-mood-actions{justify-content:center;min-height:0;margin-top:6px}
    .st-day-page .st-day-history-mood .st-day-mood-save{display:none}
    .st-day-page .st-day-tags button svg{width:22px;height:22px;stroke-width:1.65}
    .st-day-page .st-day-split-edit[disabled]{cursor:default}
    .st-day-page .st-day-split-edit.history-empty::before{display:none}
    .st-day-carousel-lane .st-day-weekday{transform:scale(calc(1 + var(--day-emphasis,0)*.12))}
    .st-day-carousel-lane .st-day-date.center-focus .st-day-date-number{font-weight:700}
    .st-day-carousel .st-day-side-hint{top:calc(24px + var(--calendar-half-slot,46px));transform:translateY(-50%);z-index:4;font-size:22px;line-height:24px;font-weight:400;color:#aaa;display:grid;place-items:center;width:14px;height:34px;background:transparent;border:none;opacity:.82;pointer-events:none}
    /* Dedicated side gutters: arrows never sit on a date or its orbit. */
    .st-day-page .st-day-carousel{--calendar-arrow-gutter:17px}
    .st-day-carousel .st-day-carousel-viewport{width:calc(100% - 2 * var(--calendar-arrow-gutter));margin-inline:auto}
    .st-day-carousel .st-day-side-hint{width:12px}
    .st-day-carousel .st-day-side-hint.left{left:0}.st-day-carousel .st-day-side-hint.right{right:0}
    @media(max-width:360px){.st-day-page .st-day-carousel{width:calc(100% + 12px);margin-inline:-6px;--calendar-arrow-gutter:14px}.st-day-carousel .st-day-side-hint{width:10px;font-size:18px}}
    .st-day-page .st-day-month-grid .st-day-date.selected .st-day-orbit{outline:1.5px solid var(--calendar-frame,#d6e2ed)!important;outline-offset:2px}
    .st-day-month-viewport{overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none;min-width:0;position:relative}
    .st-day-month-lane{display:flex;width:100%;will-change:transform;transform:translate3d(-100%,0,0)}
    .st-day-month-panel{flex:0 0 100%;min-width:0;box-sizing:border-box;padding:0 2px}
    .st-day-month-panel .st-day-month-grid{grid-template-rows:20px repeat(var(--month-weeks,5),48px);margin-top:4px;gap:3px}.st-day-month-lane{align-items:flex-start}.st-day-calendar:has(.st-day-month-viewport){padding-bottom:0}
    .st-day-month-panel .st-day-grid>span{display:grid;place-items:center}
    .st-day-month-panel .st-day-date{height:48px;box-sizing:border-box;grid-template-rows:31px 13px;gap:1px;padding:1px 0;touch-action:pan-y}
    .st-day-month-panel .st-day-orbit-slot{height:31px}
    .st-day-month-panel .st-day-orbit{width:min(85%,31px)}
    @media(prefers-reduced-motion:reduce){.st-day-month-lane{transition:none!important}}
    /* Match approved chat UI: compact split capsule; neutral native-style
       rail, only its tiny lower ticks carry the day colour. */
    .st-day-page:not(.has-day-mood){--day-accent:#eee}
    .st-day-split-grid{display:grid;gap:7px;min-width:0;--state-tile-height:36px}
    .st-day-split-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;align-items:stretch}
    .st-day-page .st-day-split{display:flex;min-width:0;height:var(--state-tile-height);min-height:var(--state-tile-height);max-height:var(--state-tile-height);border:1px solid #333;border-radius:13px;background:#191919;align-items:stretch;overflow:hidden;box-sizing:border-box}
    .st-day-page .st-day-split.chosen,.st-day-page .st-day-split.open{border-color:var(--day-outline)}
    .st-day-page .st-day-split button{background:transparent;border:0;color:#929292;min-width:0;min-height:0;margin:0;box-shadow:none;font:400 11.5px/1.16 -apple-system,BlinkMacSystemFont,"SF Pro Text",Arial,sans-serif;touch-action:manipulation}
    .st-day-page .st-day-split-main{flex:1 1 0;display:flex;align-items:center;gap:4px;text-align:left;padding:3px 3px 3px 6px;overflow:hidden}
    .st-day-split-main svg{width:15px;height:15px;flex:none}
    .st-day-split-main span{flex:1;min-width:0;max-width:100%;word-break:normal;overflow-wrap:normal;hyphens:none;white-space:normal;overflow:hidden;line-height:1.16}
    .st-day-split-main span[data-fit-overflow="true"]{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
    .st-day-split-main span[data-fit-single="true"]{display:block;white-space:nowrap;text-overflow:ellipsis}
    .st-day-page .st-day-split-edit{position:relative;width:26px;flex:none;display:grid;place-items:center;padding:0 2px 0 3px;border:0;font-size:12px;font-variant-numeric:tabular-nums}
    .st-day-split-edit::before{content:"";position:absolute;left:0;top:5px;bottom:5px;width:1px;background:#414141}
    .st-day-split-edit svg{width:15px;height:15px}
    .st-day-split.chosen .st-day-split-main span{color:#f2f2f2}
    .st-day-split.chosen svg,.st-day-page .st-day-split.open .st-day-split-edit,.st-day-page .st-day-split.chosen .st-day-split-edit{color:var(--day-accent)}
    .st-day-split button:disabled{opacity:1}
    .st-day-page .st-day-state-card .st-day-plus{width:22px;height:22px;font-size:17px;line-height:1;background:transparent;border-color:#575757}
    .st-day-page .st-day-intensity-editor{margin:2px 0;padding:10px;border:1px solid var(--day-outline);border-radius:14px;gap:6px;background:#181818}
    .st-day-intensity-head{display:flex;align-items:center;gap:6px;min-width:0}
    .st-day-intensity-head svg{width:17px;height:17px;color:var(--day-accent);flex:none}
    .st-day-intensity-head b{font-size:13px;font-weight:550;flex:1;overflow-wrap:normal;line-height:1.2}
    .st-day-intensity-head output{font-size:18px;font-weight:650;color:var(--day-accent);white-space:nowrap;font-variant-numeric:tabular-nums}
    .st-day-page .st-day-intensity-close{width:20px;height:26px;min-height:0;flex:none;background:none;border:0;padding:0;color:#929292;font-size:20px;line-height:1;box-shadow:none}
    .st-day-intensity-rail{position:relative;height:39px;margin:4px 0 0;--intensity-progress:50%;--thumb-width:32px}
    .st-day-intensity-track{position:absolute;left:16px;right:16px;top:13.5px;height:5px;border-radius:99px;background:#353535;pointer-events:none}
    .st-day-intensity-track:before{content:"";display:block;height:100%;width:var(--intensity-progress);background:#0b0b0b;border-radius:99px}
    .st-day-intensity-dots{position:absolute;left:14.5px;right:14.5px;top:27px;height:3px;display:flex;justify-content:space-between;align-items:center;pointer-events:none}
    .st-day-intensity-dots i{width:3px;height:3px;border-radius:50%;background:#454545;flex:none;transition:background .12s}
    .st-day-intensity-dots i.lit{background:var(--day-accent)}
    .st-day-page .st-day-intensity-rail input[type=range]{position:absolute;left:0;top:0;width:100%;height:32px;min-height:0;padding:0;margin:0;appearance:none;-webkit-appearance:none;background:transparent;border:0;box-shadow:none;touch-action:pan-y;cursor:pointer;outline-offset:2px}
    .st-day-intensity-rail input::-webkit-slider-runnable-track{height:22px;background:transparent;border:0}
    .st-day-intensity-rail input::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:32px;height:22px;margin:0;border-radius:999px;border:0;background:transparent;box-shadow:none}
    .st-day-intensity-rail input::-moz-range-track{height:22px;background:transparent;border:0}
    .st-day-intensity-rail input::-moz-range-thumb{width:32px;height:22px;border-radius:999px;border:0;background:transparent;box-shadow:none}
    .st-day-intensity-thumb-lane{position:absolute;left:16px;right:16px;top:0;height:32px;pointer-events:none;z-index:1}
    .st-day-intensity-thumb{position:absolute;left:var(--intensity-progress);top:50%;width:32px;height:22px;box-sizing:border-box;border-radius:999px;transform:translate(-50%,-50%);background:#fafafa;border:1px solid transparent;box-shadow:0 1px 4px #0004;pointer-events:none;transition:width .20s cubic-bezier(.2,.85,.25,1.15),height .20s cubic-bezier(.2,.85,.25,1.15),background .14s,border-color .14s,box-shadow .14s}
    .st-day-intensity-rail.dragging .st-day-intensity-thumb{width:52px;height:33px;background:linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,.035) 43%,rgba(255,255,255,.075) 100%);border-color:rgba(255,255,255,.13);box-shadow:0 3px 9px #0008,inset 0 1px 2px #ffffff0b,inset 0 -1px 2px #ffffff08}
    .st-day-intensity-rail:focus-within .st-day-intensity-thumb{outline:0}
    .st-day-intensity-rail:has(input:focus-visible) .st-day-intensity-thumb{outline:1px solid #aaa;outline-offset:3px}
    .st-day-intensity-rail input[type=range]{z-index:2}
    .st-day-intensity-labels{display:flex;justify-content:space-between;color:#999;font-size:10px;line-height:1.2;margin-top:-3px}
    .st-day-intensity-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:3px}
    .st-day-page .st-day-intensity-actions .st-day-chip{min-height:28px;height:28px;border-radius:999px;font-size:12px;font-weight:500;padding:0 6px;box-shadow:none;line-height:1}
    .st-day-page .st-day-intensity-actions .st-day-chip:not(.chosen){background:transparent;border-color:#555;color:#b9b9b9}
    .st-day-page .st-day-intensity-actions .st-day-chip.chosen{background:#f5f5f5;border-color:#f5f5f5;color:#111;box-shadow:none}
    .st-day-page .st-day-intensity-actions button:disabled{opacity:.38}
    @media(max-width:370px){.st-day-page .st-day-split-main{gap:3px;padding-left:4px}.st-day-split-main svg{width:13px;height:13px}.st-day-page .st-day-split-edit{width:23px}}
    @media(prefers-reduced-motion:reduce){.st-day-intensity-thumb{transition:none}}
    /* Recorded mood carries through the daily counters and journal icon tiles. */
    .st-day-page.has-day-mood .st-day-counter-cell b{color:var(--day-accent)}
    .st-day-page.has-day-mood .st-journal-icon{background:color-mix(in srgb,var(--day-accent) 18%,#202020);color:color-mix(in srgb,var(--day-accent) 65%,#fff)}
    .st-day-counter-cell b,.st-journal-icon{transition:color .2s,background-color .2s}
    /* Today guide: same flat scrolling sheet as the Pulse information. */
    .st-day-guide{font-size:13px;line-height:1.5;display:grid;gap:12px;overflow:auto;max-height:65dvh;padding-right:2px;overscroll-behavior:contain;min-width:0}
    #st34Layer .st-top.st-top-main{align-items:center}
    #st34Layer .st-top.st-top-main .st-title{margin:0!important;line-height:1.2}
    #st34Layer .st-top.st-top-main .st-back{flex:none}
    .st-day-page .st-day-mood-actions .st-day-small{min-width:0;line-height:1.35}
    .st-day-page .st-day-mood-actions .st-day-mood-save{flex:none}
    .st-journal-wrap{display:flex;align-items:center;gap:6px;min-width:0}
    .st-journal-wrap>.st-journal-entry{flex:1;min-width:0;width:auto;border-bottom:0!important}
    .st-journal-wrap{border-bottom:1px solid #303030}
    .st-journal-wrap:last-child{border-bottom:0}
    .st-journal-delete{flex:none;width:30px;height:32px;display:grid;place-items:center;border:0;border-radius:9px;background:transparent;color:#888;cursor:pointer}
    .st-journal-delete svg{width:16px;height:16px}
    .st-journal-delete:active{background:#292929;color:#eee}
    .st-journal-delete:disabled{opacity:.4}
    .st-day-guide h3{font-size:15px;line-height:1.3;margin:0;color:#f1f1f1;font-weight:650}
    .st-day-guide p{margin:0;color:#bbb;line-height:1.5}
    .st-day-guide-rule{height:1px;background:#ffffff20;margin:2px 0}
    .st-day-guide .st-guide-subtitle{font-size:13px;font-weight:650;color:#eee;margin:4px 0 0}
    .st-day-guide .st-guide-instruction{display:grid;grid-template-columns:54px minmax(0,1fr);align-items:center;gap:10px}
    .st-guide-instruction>svg{width:54px;height:auto;max-height:58px;color:#ccc}
    .st-day-guide .st-guide-clock-sample{display:block;width:min(100%,260px);height:auto;margin:auto}
    .st-day-guide .st-guide-legend-art{width:54px;height:54px;display:grid;place-items:center}
    .st-guide-legend-art svg{width:100%;height:100%;display:block}
    .st-day-guide .st-guide-growth{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;align-items:start}
    .st-guide-growth .st-day-guide-example .st-day-guide-glyph{width:min(100%,44px)}
    .st-day-guide .st-guide-mood-key{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;align-items:start}
    .st-guide-mood-key>div{display:grid;justify-items:center;gap:5px;min-width:0;text-align:center}
    .st-guide-mood-key .st-guide-mood-orb{position:relative;display:grid;place-items:center;aspect-ratio:1;width:min(100%,56px);border:1px solid var(--guide-mood);border-radius:50%;overflow:hidden;background:#151515}
    .st-guide-mood-orb>svg{position:absolute;inset:0;width:100%;height:100%}
    .st-guide-mood-orb>span{position:relative;width:75%;aspect-ratio:1;display:grid;place-items:center;font-size:26px;line-height:1}
    .st-guide-mood-orb>span canvas{width:100%;height:auto;max-height:100%}
    .st-guide-mood-key small{font-size:9px;color:var(--guide-mood);line-height:1.25;overflow-wrap:anywhere}
    .st-day-guide .st-guide-play-only{background:#fafafa;color:#111;display:flex;justify-content:center;align-items:center;gap:8px;padding:10px 14px;border-radius:999px;font-weight:650}
    .st-guide-play-only i{display:grid;place-items:center;border-radius:50%;width:25px;height:25px;background:#151515;color:white;font-style:normal}
    .st-guide-play-only i svg{width:12px;height:12px;fill:currentColor;stroke:none}
    .st-guide-block{display:grid;gap:8px;min-width:0}.st-guide-block h3{margin:3px 0}.st-guide-preview{border:1px solid #363636;border-radius:16px;padding:10px;background:#101010;min-width:0;display:grid;gap:8px;color:#eee;font-size:12px}.st-guide-preview svg:not(.st-day-guide-glyph svg){vertical-align:middle}.st-guide-preview [data-demo-only]{pointer-events:none}.st-guide-preview .st-day-guide-glyph{width:100%}.st-guide-preview .st-day-guide-example .st-day-guide-glyph{width:min(100%,44px)}.st-guide-preview .st-day-frame-preview{background:transparent;min-height:110px}.st-guide-preview .st-day-month-grid{grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:0}.st-guide-month-cell{display:grid;justify-items:center;gap:2px;font-size:9px;color:#aaa}.st-guide-month-cell .st-day-guide-glyph{width:min(100%,24px)}.st-guide-month-cell.selected .st-day-guide-glyph{outline:1px solid #eee;outline-offset:2px}.st-guide-preview .st-day-mood-chronology{display:flex;justify-content:space-around;align-items:center;gap:5px}.st-guide-preview .st-day-mood-cell{display:grid;justify-items:center;gap:3px;min-width:0}.st-guide-preview .st-day-mood-emoji{display:grid;place-items:center;width:33px;height:33px;border:1px solid currentColor;border-radius:50%;font-size:21px;overflow:hidden}.st-guide-preview .st-day-mood-emoji canvas{max-width:100%;max-height:100%}.st-guide-preview .st-day-mood-plus{font-size:21px;border:1px solid #aaa;border-radius:50%;width:33px;height:33px;display:grid;place-items:center;color:#aaa}.st-guide-preview .st-day-split-grid{gap:6px}.st-guide-preview .st-day-split-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.st-guide-preview .st-day-split{display:flex;align-items:center;min-width:0;border:1px solid #444;border-radius:13px;background:#191919;padding:5px;font-size:10px;gap:4px}.st-guide-preview .st-day-split.chosen{border-color:#4fd39a}.st-guide-preview .st-day-split svg,.st-guide-preview .st-day-tags svg{width:15px;height:15px;flex:none}.st-guide-preview .st-day-split-edit{margin-left:auto;border-left:1px solid #444;padding-left:5px;white-space:nowrap}.st-guide-preview .st-day-tags{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.st-guide-preview .st-day-tags span{display:flex;align-items:center;justify-content:center;gap:3px;border:1px solid #444;border-radius:10px;padding:7px 2px;font-size:10px}.st-guide-preview .st-day-tags .chosen{border-color:#4fd39a;color:#4fd39a}.st-guide-preview .st-guide-pill{display:flex;align-items:center;justify-content:center;gap:6px;padding:11px;border-radius:999px;background:#fafafa;color:#111;font-weight:650}.st-guide-preview .st-guide-pill.muted{background:#303030;color:#ddd}.st-guide-preview .st-guide-pill svg{width:17px;height:17px}.st-guide-preview .st-guide-input{border:1px solid #454545;border-radius:12px;padding:10px;min-height:40px;color:#aaa}.st-guide-preview .st-guide-slider{height:4px;background:linear-gradient(90deg,#4fd39a 60%,#444 60%);border-radius:4px;margin:9px 2px;position:relative}.st-guide-preview .st-guide-slider:after{content:"";position:absolute;left:60%;top:50%;transform:translate(-50%,-50%);width:15px;height:15px;border-radius:50%;background:#a2dfc3}.st-guide-preview .st-guide-scores{display:flex;justify-content:space-between;font-size:9px;color:#999}.st-guide-preview .st-day-counter{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.st-guide-preview .st-day-counter-cell{text-align:center;border:1px solid #393939;border-radius:12px;padding:7px 3px;font-size:10px}.st-guide-preview .st-day-counter-cell b{font-size:18px;display:block}.st-guide-preview .st-journal-entry{display:flex;gap:7px;align-items:center;padding:6px 0;border-bottom:1px solid #333}.st-guide-preview .st-journal-entry time{font-size:10px;color:#aaa}.st-guide-preview .st-journal-icon svg{width:16px;height:16px}.st-guide-preview .st-journal-entry b,.st-guide-preview .st-journal-entry span{font-size:11px}.st-guide-preview .st-guide-filters{display:flex;flex-wrap:wrap;gap:4px}.st-guide-preview .st-guide-filters span{border:1px solid #444;border-radius:10px;padding:4px 7px;font-size:10px}.st-guide-preview .st-guide-filters span:first-child{background:#eee;color:#111}
    .st-day-guide-series{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;align-items:start;text-align:center;min-width:0}
    .st-day-guide-example{display:grid;gap:5px;justify-items:center;align-content:start;min-width:0;color:#aaa;font-size:9px;line-height:1.3}
    .st-day-guide-glyph{width:min(100%,44px);aspect-ratio:1;border:1px solid #414141;background:#191919;border-radius:50%;box-sizing:border-box;display:grid;place-items:center;color:#eee}
    .st-day-guide-glyph svg{width:100%;height:100%;display:block}
    .st-day-guide-legend{display:grid;grid-template-columns:56px minmax(0,1fr);gap:12px;align-items:center;min-width:0}
    .st-day-guide-legend .st-day-guide-glyph{width:54px}
    .st-day-guide-legend b{display:block;font-size:13px}
    .st-day-guide-legend p{font-size:12px;margin-top:2px}
    .st-day-guide-symbol{display:grid;place-items:center;width:54px;height:42px;color:#aaa}
    .st-day-guide-symbol svg{width:26px;height:26px}
    .st-day-guide-colors{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
    .st-day-guide button{font:inherit;cursor:pointer;touch-action:manipulation;color:#ddd}
    .st-day-guide-color{display:grid;justify-items:center;gap:4px;background:none;border:0;padding:2px 0;color:#ddd}
    .st-day-guide-color .st-day-guide-glyph{width:min(100%,48px)}
    .st-day-guide-color[aria-pressed=true] .st-day-guide-glyph{outline:1px solid currentColor;outline-offset:2px}
    .st-day-guide-color>span:last-child{font-size:20px;line-height:1.25}
    .st-day-guide-demo{display:grid;justify-items:center;gap:5px}
    .st-day-guide-demo .st-day-guide-glyph{width:168px}
    .st-day-guide-demo output{font-size:22px;font-weight:650;font-variant-numeric:tabular-nums}
    .st-day-guide-range{width:100%;margin:0;accent-color:#eee}
    #stTodayTools{display:flex;flex:0 0 auto!important;gap:6px;align-items:center;justify-content:flex-end;margin-left:auto;min-width:0}
    /* One native header inside the scrolling sheet. Sticky is relative to
       .st-wrap (or the layer in the legacy layout), never the viewport. */
    #st34Layer .st-top.st-today-header{position:static;flex:0 0 auto;z-index:50;box-sizing:border-box;align-items:center;gap:9px;background:#0a0a0a;padding:0 0 8px;margin:0 0 9px}
    #st34Layer .st-top.st-today-header>.st-back{width:36px;height:36px;flex:0 0 36px;font-size:22px}
    #st34Layer .st-top.st-today-header>div:not(#stTodayTools){flex:1;min-width:0}
    #st34Layer .st-top.st-today-header .st-title{font-size:23px;font-weight:650;line-height:1.15;margin:0!important;overflow-wrap:anywhere}
    body:has(#st34InfoOverlay) #st34Layer .st-top.st-today-header{visibility:hidden}
    #stTodayTools[hidden]{display:none!important}
    .st-today-tool{width:29px;height:29px;border:1px solid #555;border-radius:50%;background:#0a0a0a;color:#ddd;display:grid;place-items:center;font:14px system-ui;padding:0;touch-action:manipulation}
    .st-today-tool svg{width:17px;height:17px;stroke:currentColor;fill:none}
    .st-day-frame-choices{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.st-day-frame-choices button{min-width:0;display:grid;justify-items:center;gap:5px;padding:7px 2px;border:1px solid #393939;border-radius:12px;background:#151515;color:#ccc;font:10px system-ui;text-align:center}.st-day-frame-choices button[aria-pressed=true]{border-color:#eee;color:#fff}.st-day-frame-choices i{width:25px;height:25px;border:1.5px solid;border-radius:50%;display:block}
    .st-day-frame-preview{position:relative;min-height:116px;background:#0b0b0b;border-radius:12px;overflow:hidden}.st-day-frame-preview-cell{position:absolute;top:5px;left:50%;width:var(--sample-hit);transform:translateX(calc(-50% + var(--sample-x)));display:grid;justify-items:center;grid-template-rows:12px 76px 19px;align-items:center;gap:2px;min-width:0;color:#aaa;font-size:10px}.st-day-frame-preview-cell .st-day-guide-glyph{width:var(--sample-diameter);max-width:none}.st-day-frame-preview-cell.is-focus .st-day-guide-glyph{outline:1.5px solid var(--preview-frame);outline-offset:var(--sample-gap);background:#080808}.st-day-frame-preview-cell>span:last-child{font-size:var(--sample-number);font-variant-numeric:tabular-nums}.st-day-frame-preview-cell.is-focus>span:last-child{color:#fff;font-weight:650}
    .st-day-color-label{display:grid;gap:7px;font-size:12px}.st-day-color-swatches{display:flex;gap:5px}.st-day-color-swatches i{flex:1;height:14px;border-radius:8px}.st-day-color-edges{display:flex;justify-content:space-between;font-size:11px;color:#aaa}
    .st-day-guide-presets{display:flex;justify-content:space-between;gap:4px}
    .st-day-guide-presets button{background:transparent;border:1px solid #383838;border-radius:12px;padding:5px 8px;font-size:11px;min-width:0}
    .st-day-guide-presets button[aria-pressed=true]{background:#eee;color:#111;border-color:#eee}
    .st-day-guide-flags{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
    .st-day-guide-flags button{display:flex;align-items:center;gap:6px;border:1px solid #393939;border-radius:12px;background:#1a1a1a;min-height:33px;padding:6px 8px;text-align:left;font-size:11px}
    .st-day-guide-flags button svg{width:15px;height:15px;flex:none;color:#888}
    .st-day-guide-flags button[aria-pressed=true]{background:#080808;border-color:var(--guide-accent,#eee);color:#eee}
    .st-day-guide-flags button[aria-pressed=true] svg{color:var(--guide-accent,#eee)}
    .st-day-guide-calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;align-items:center;text-align:center;padding:0 0 4px}
    .st-day-guide-date{display:grid;grid-template-rows:15px 54px 21px;gap:3px;justify-items:center;align-items:center;min-width:0;color:#999;font-size:11px}
    .st-day-guide-date .st-day-guide-glyph{width:min(84%,36px)}
    .st-day-guide-date.is-focus{position:relative;color:var(--guide-accent,#eee);font-weight:650;font-size:17px}
    .st-day-guide-date.is-focus::before{content:"";position:absolute;top:45px;left:50%;width:54px;height:54px;transform:translate(-50%,-50%);border:1.5px solid var(--guide-accent,#eee);border-radius:50%;pointer-events:none;box-sizing:border-box}
    .st-day-guide-date.is-focus .st-day-guide-glyph{width:42px;background:#080808}
    .st-day-guide-date small{font-size:10px;font-weight:400}
    .st-day-guide-tip{display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;align-items:start}
    .st-day-guide-tip svg{width:24px;height:24px;color:#aaa}
    /* Selected observations share the note editor's black surface.
       Keep selection borders, icon accents and the unselected grey surfaces. */
    .st-day-page .st-day-moods button.chosen,
    .st-day-page .st-day-split.chosen,
    .st-day-page .st-day-tags button.chosen{background:#080808;border-color:var(--day-outline)}
    .st-day-page .st-day-split.chosen{transition:background .2s,border-color .2s}
    .st-day-page .st-day-split.chosen button{background:transparent}
    /* Original gold #08 miniature; leave native emoji as graceful fallback. */
    .st-day-moods button{display:grid;place-items:center;overflow:hidden;position:relative;touch-action:manipulation}
    .st-day-moods button .st-day-native-face[hidden]{display:none}
    .st-day-moods button canvas.st-day-squish-face{display:block;width:88%;height:88%;object-fit:contain;pointer-events:none}
    .st-day-moods button:not(.chosen){transition:filter .2s,opacity .2s,border-color .2s}
    /* Mood history is clipped inside the card; add is the final scrolling item. */
    .st-day-page .st-day-card.st-day-mood-card{overflow:hidden}
    .st-day-mood-row{--mood-small:44px;--mood-large:70px;--mood-cell:64px;position:relative;min-width:0;margin-inline:-13px;overflow:hidden}
    .st-day-page .st-day-moods.st-day-mood-track{display:flex;gap:0;align-items:start;min-width:0;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain;touch-action:pan-x pan-y;cursor:grab;min-height:96px}
    .st-day-mood-track::-webkit-scrollbar{display:none}
    .st-day-mood-row{--mood-large:70px;--mood-cell:78px}
    .st-day-mood-track :is(.st-day-mood-cell,.st-day-mood-add-cell){padding-top:7px;padding-bottom:4px;box-sizing:content-box}
    .st-day-mood-observation-dots{position:absolute;top:7px;left:50%;width:var(--mood-large);height:var(--mood-large);overflow:visible;pointer-events:none;transform:translateX(-50%) scale(var(--mood-scale,.6285714));transform-origin:center}
    .st-day-period-bar,.st-day-scope-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:7px;font-size:11px;color:#aaa}
    .st-day-period-bar button,.st-day-scope-bar button{border:1px solid #414141;border-radius:12px;background:#181818;color:#bbb;padding:6px 9px;font:inherit}
    .st-day-scope-bar button[aria-pressed=true]{border-color:var(--day-outline);color:var(--day-accent-text)}
    .st-day-scope-question{flex-basis:100%;color:#eee;line-height:1.4}
    .st-day-page .st-day-split.chosen,.st-day-page .st-day-tags button.chosen{border-color:var(--observation-accent,var(--day-outline))}
    .st-day-page .st-day-split.chosen svg,.st-day-page .st-day-tags button.chosen svg.st-day-state-orbit{color:var(--observation-accent,var(--day-accent))}
    .st-day-note-saved{border-color:var(--observation-accent,#555)}
    .st-day-page.has-day-mood .st-journal-entry .st-journal-icon,.st-day-page .st-journal-entry .st-journal-icon{background:color-mix(in srgb,var(--observation-accent,#aaa) 18%,#202020);color:color-mix(in srgb,var(--observation-accent,#aaa) 65%,#fff)}
    .st-day-scope-bar[hidden],.st-day-period-bar[hidden],.st-day-page>section[hidden],.st-day-history-time[hidden]{display:none!important}
    .st-day-scope-modal{position:fixed;inset:0;z-index:2147483100;display:grid;place-items:center;padding:22px;background:rgba(0,0,0,.72);box-sizing:border-box;overscroll-behavior:contain}
    .st-day-scope-dialog{width:min(100%,350px);box-sizing:border-box;padding:20px;border:1px solid #494949;border-radius:23px;background:#151515;color:#eee;display:grid;gap:10px;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",Arial,sans-serif;animation:st-day-scope-enter .22s cubic-bezier(.22,.8,.25,1) both}
    .st-day-scope-dialog h3{font-size:17px;line-height:1.35;margin:0;font-weight:600}
    .st-day-scope-dialog p{font-size:12px;line-height:1.45;color:#aaa;margin:0 0 3px}
    .st-day-scope-dialog button{display:grid;gap:4px;text-align:left;border:1px solid #494949;border-radius:15px;background:#202020;color:#eee;padding:12px;font:inherit;min-height:52px}
    .st-day-scope-dialog button b{font-size:14px;font-weight:600}
    .st-day-scope-dialog button small{font-size:11px;color:#aaa;line-height:1.4}
    .st-day-scope-dialog button:active{background:#333}
    @keyframes st-day-scope-enter{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
    @media(prefers-reduced-motion:reduce){.st-day-scope-dialog{animation:none}}
    .st-day-period-bar{justify-content:center;gap:6px;margin-top:5px}
    .st-day-period-bar button.st-day-all-periods{border:1px solid #414141;background:transparent;color:#aaa;font-size:11px;padding:6px 11px;border-radius:999px}
    .st-day-period-bar button.st-day-all-periods[aria-pressed=true]{border-color:#777;background:#242424;color:#eee}
    .st-day-history-time{background:#151515;border:1px solid #444;color:#eee;border-radius:10px;min-height:30px;min-width:0;max-width:90px;box-sizing:border-box;padding:4px 7px;font:inherit;color-scheme:dark}.st-day-page>.st-day-history-scope{justify-content:center;gap:5px;margin:0;min-width:0;width:100%;box-sizing:border-box;padding:0 2px;align-items:center}.st-day-history-scope button{white-space:nowrap;min-height:30px;padding:5px 8px}.st-day-history-scope>span{white-space:nowrap}
    .st-day-launch-host{--day-launch-width:82%;--day-launch-gap:6px;position:relative;display:grid;gap:7px;min-width:0;width:100%;justify-items:center}
    .st-day-launch-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--day-launch-gap);width:var(--day-launch-width);box-sizing:border-box;min-width:0;margin-top:3px}
    .st-day-launch-pair.st-day-launch-single{grid-template-columns:minmax(0,1fr);gap:0}
    .st-day-page .st-day-launch-pair button{width:100%;height:52px;box-sizing:border-box;min-width:0;display:flex;justify-content:center;align-items:center;gap:0;border:0;border-radius:999px;background:#303030;color:#e4e4e4;padding:5px 12px;font:inherit;font-size:clamp(9.5px,2.7vw,11.5px);line-height:1.2;font-weight:600;text-align:center;white-space:normal;overflow:hidden}
    .st-day-launch-pair button .st-day-launch-content{display:flex;flex:0 1 auto;min-width:0;max-width:100%;align-items:center;justify-content:center;gap:6px}.st-day-launch-pair button .st-day-launch-content svg{width:13px;height:13px;flex:none;opacity:.86}.st-day-launch-pair button .st-day-launch-label{min-width:0;display:grid;gap:0;white-space:normal;overflow-wrap:normal;word-break:normal;text-align:center}.st-day-launch-pair button .st-day-launch-label>span{display:block;white-space:nowrap;line-height:1.2}@media(max-width:340px){.st-day-page .st-day-launch-pair button{padding-inline:8px;font-size:9.5px}.st-day-launch-pair button .st-day-launch-content{gap:4px}.st-day-launch-pair button .st-day-launch-content svg{width:11px;height:11px}}
    .st-day-page .st-day-launch-pair button[aria-pressed=true]{background:#eaeaea;color:#161616}
    .st-day-page .st-day-launch-single button{font-size:clamp(11px,3.1vw,13px)}
    .st-day-launch-morph{position:absolute;top:3px;left:50%;transform:translateX(-50%);width:var(--day-launch-width);height:52px;pointer-events:none;z-index:3;overflow:visible}
    .st-day-launch-host.is-morphing .st-day-launch-pair,.st-day-launch-host.is-morphing>.st-day-action{opacity:0;pointer-events:none}
    .st-day-launch-host.is-morphing .st-day-launch-hint{opacity:0}
    .st-day-note-saved .st-day-past-note-edit{justify-self:end;background:none;border:0;color:#aaa;padding:3px 6px;font:inherit;font-size:11px}
    .st-day-note-saved .st-day-past-note-edit svg{width:16px;height:16px}
    .st-day-note-saved .st-day-past-note-edit-field{width:100%;box-sizing:border-box;min-height:80px}
    .st-day-mood-track.dragging{scroll-snap-type:none;cursor:grabbing;user-select:none}
    .st-day-mood-track:before,.st-day-mood-track:after{content:"";flex:0 0 max(0px,calc((100% - var(--mood-cell))/2))}
    .st-day-mood-track.has-add:after{flex-basis:max(0px,calc((100% - var(--mood-cell))/2 - var(--mood-cell)))}
    .st-day-mood-track :is(.st-day-mood-cell,.st-day-mood-add-cell){flex:0 0 var(--mood-cell);min-width:0;display:grid;justify-items:center;grid-template-columns:minmax(0,1fr);grid-template-rows:var(--mood-large) 17px;align-items:center;gap:5px;position:relative}
    .st-day-mood-track .st-day-mood-cell{scroll-snap-align:center}
    .st-day-mood-track .st-day-mood-add-cell{scroll-snap-align:none}
    .st-day-page .st-day-mood-track .st-day-mood-cell button{width:var(--mood-large);height:var(--mood-large);min-height:0;aspect-ratio:1;box-sizing:border-box;filter:none;opacity:1;background:#080808;border:1.5px solid var(--mood-choice);border-radius:50%;box-shadow:none;font-size:37px;transform:scale(var(--mood-scale,.6285714));transform-origin:center;transition:none;touch-action:pan-x pan-y}
    .st-day-page .st-day-mood-track .st-day-mood-cell button.chosen{background:#080808;border-color:var(--mood-choice);box-shadow:none}
    .st-day-page .st-day-mood-track .st-day-mood-cell canvas.st-day-squish-face{width:88%;height:88%}
    .st-day-mood-track .st-day-mood-cell time{font-size:10px;line-height:1;color:#aaa;white-space:nowrap;font-variant-numeric:tabular-nums}
    .st-day-mood-track .st-day-mood-cell:has(button.chosen) time{color:#eee}
    .st-day-page .st-day-mood-row .st-day-mood-add{width:var(--mood-small);height:var(--mood-small);min-height:0;box-sizing:border-box;flex:none;font-size:24px;display:grid;place-items:center;padding:0;background:#191919;border:1px solid #424242;color:#ddd;filter:none;opacity:1;touch-action:pan-x pan-y}
    .st-day-mood-track .st-day-mood-add-cell>.st-day-mood-add{grid-row:1;margin:0;line-height:1;justify-self:center;align-self:center}
    .st-day-mood-empty{min-height:96px;display:grid;place-items:center;text-align:center;color:#aaa;font-size:11px;margin:0 auto;max-width:calc(var(--mood-large) + 20px)}
    .st-day-mood-picker[hidden],.st-day-mood-actions[hidden],.st-day-state-undo[hidden]{display:none!important}
    .st-day-page .st-day-split-main svg.st-day-state-orbit,.st-guide-preview .st-day-split svg.st-day-state-orbit{width:24px;height:24px;flex:0 0 24px;overflow:visible}
    .st-day-page .st-day-tags button svg.st-day-state-orbit,.st-guide-preview .st-day-tags svg.st-day-state-orbit{width:24px;height:24px;flex:none;overflow:visible}
    .st-day-page .st-day-tags button.chosen svg.st-day-state-orbit{color:var(--day-accent)}
    .st-day-state-undo{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:6px;font-size:10px;color:#aaa}
    .st-day-state-undo button{flex:none}
    .st-day-mood-picker{margin-top:6px;padding-top:9px;border-top:1px solid #292929}
    .st-day-mood-picker.first-mood{margin-top:0;padding-top:0;border-top:0}
    .st-day-mood-choice-cell{min-width:0;display:grid;justify-items:center;align-content:start;gap:5px;transition:opacity .18s ease}
    .st-day-mood-choice-label{font-size:10px;line-height:1.15;color:#aaa;text-align:center;min-height:23px;max-width:100%;overflow-wrap:normal;cursor:pointer}
    .st-day-mood-picker.committing .st-day-mood-choice-cell:not(:has(button.chosen)){opacity:0;pointer-events:none}
    .st-day-mood-picker.committing .st-day-mood-choice-label{opacity:0;transition:opacity .18s}
    @media(prefers-reduced-motion:reduce){.st-day-mood-choice-cell,.st-day-mood-choice-label{transition:none!important}}
    .st-day-page .st-day-mood-picker .st-day-moods{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
    .st-day-page .st-day-mood-picker .st-day-moods button{width:100%;height:auto;aspect-ratio:1;min-height:0;display:grid;place-items:center;font-size:25px;padding:0;box-sizing:border-box;-webkit-appearance:none;appearance:none;border-radius:50%;background:#191919;border:1px solid #333;filter:none;opacity:1;box-shadow:inset 0 0 0 .5px #333;transition:border-color .2s,background .2s,box-shadow .2s}
    .st-day-page .st-day-mood-picker .st-day-moods button :is(.st-day-squish-face,.st-day-native-face){filter:grayscale(1);opacity:.76;transition:filter .2s,opacity .2s}
    .st-day-page .st-day-mood-picker .st-day-moods button.chosen{filter:none;opacity:1;background:#080808;border-color:var(--mood-choice);box-shadow:none}
    .st-day-page .st-day-mood-picker .st-day-moods button.chosen :is(.st-day-squish-face,.st-day-native-face){filter:none;opacity:1}
    .st-day-page .st-day-mood-picker .st-day-moods button:disabled:not(.chosen){opacity:1}
    .st-day-page .st-day-mood-picker .st-day-mood-actions{justify-content:flex-start;margin-top:8px}
    .st-day-page .st-day-card h3>.st-day-plus,.st-day-page .st-day-card h3>.st-day-plus[aria-expanded="true"]{width:22px;height:22px;min-width:22px;min-height:22px;flex:0 0 22px;box-sizing:border-box;padding:0;display:grid;place-items:center;border:1px solid #575757;border-radius:50%;background:transparent;color:#ccc;box-shadow:none}
    .st-day-page .st-day-card h3>.st-day-plus svg{display:block;width:13px;height:13px;stroke-width:2;pointer-events:none}
    .st-day-page .st-day-split .st-day-dashboard-hide svg,.st-day-page .st-day-tags .st-day-tag-hide svg{display:block;width:13px;height:13px;stroke-width:2;pointer-events:none;color:inherit}
    .st-day-page .st-day-split .st-day-split-edit.st-day-dashboard-hide{color:#aaa;font-size:19px;line-height:1}
    .st-day-tag-edit-wrap{position:relative;min-width:0;display:grid}
    .st-day-page .st-day-tags .st-day-tag-edit-wrap>button:first-child{width:100%;box-sizing:border-box}
    .st-day-page .st-day-tags .st-day-tag-edit-wrap>button.st-day-tag-hide{position:absolute;right:3px;top:3px;min-height:0;width:22px;height:22px;padding:0;display:grid;place-items:center;gap:0;border:1px solid #555;background:#252525;color:#ddd;border-radius:50%;font-size:17px;line-height:1;z-index:1}
    .st-day-dashboard-editing .st-day-split-main:disabled,.st-day-dashboard-editing .st-day-tags button:disabled{opacity:1}
    .st-day-dashboard-done{margin-top:9px;width:100%}
    .st-day-dashboard-editing .st-day-quick:empty{display:none}
    .st34-user-insight{border:1px solid rgba(255,255,255,.14);border-radius:22px;padding:17px;margin:10px 0;background:#090909}
    .st34-user-insight h3{font-size:15px;margin:0 0 8px}.st34-user-insight p{font-size:12px;line-height:1.5;color:rgba(255,255,255,.58);margin:0}
    .st34-user-pattern{display:flex;align-items:center;gap:12px}.st34-user-preview{width:72px;height:72px;border-radius:18px;border:1px solid rgba(255,255,255,.14);background:#000;flex:none}
    .st34-user-metric{font-size:11px;color:rgba(255,255,255,.52);line-height:1.5;margin-top:6px}
    .st34-note-card.st-note-context{border-color:var(--note-accent,#444);background:#080808;padding:13px;border-radius:19px;overflow:visible}
    .st-note-context .st34-note-header{gap:6px;margin-bottom:8px;justify-content:flex-start}
    .st-note-context .st34-note-date{margin-right:auto}
    .st-note-context .st34-note-actions button{width:30px;height:30px;background:transparent;border:0;color:#888}
    .st-note-context .st34-note-text{font-size:14px;line-height:1.5;margin:0;color:#fff}
    .st-note-mood{flex:none;width:42px;height:42px;display:grid;place-items:center;border:0;background:none;padding:0;color:#eee;font-size:27px;cursor:pointer}
    .st-note-mood[hidden],.st-note-context-tools[hidden]{display:none!important}
    .st-note-mood canvas{width:100%;height:100%;display:block}
    .st-note-mood-picker{display:flex;gap:5px;justify-content:space-between;margin:8px 0}
    .st-note-mood-picker[hidden]{display:none!important}
    .st-note-mood-picker button{border:1px solid #444;border-radius:50%;width:38px;height:38px;background:#080808;padding:0}
    .st-note-mood-picker button[aria-pressed=true]{border-color:var(--mood-choice)}
    .st-note-mark-groups{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:12px;margin-top:8px}
    .st-note-mark-group{display:flex;flex-wrap:wrap;justify-content:center;gap:5px}
    .st-note-mark{position:relative;display:grid;place-content:center;justify-items:center;gap:0;width:43px;height:43px;border:1px solid var(--note-accent,#777);background:#080808;color:var(--note-icon,#bbb);border-radius:50%;padding:0;cursor:pointer}
    .st-note-mark.event{border-radius:12px}
    .st-note-mark svg{width:19px;height:19px;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
    .st-note-mark small{font-size:10px;line-height:11px;color:#fff;font-variant-numeric:tabular-nums}
    .st-note-mark[aria-expanded=true]{outline:1px solid var(--note-icon,#aaa);outline-offset:2px}
    .st-note-mark-description{text-align:center;color:#ddd;font-size:12px;margin:6px 0 0;min-height:0;overflow-wrap:anywhere}
    .st-note-mark-description[hidden]{display:none}
    .st-note-visual{display:grid;place-items:center;margin:4px auto 0;width:100%;background:#080808;color:var(--note-accent,#eee);--footprint-bg:#080808}
    .st-note-visual.footprint svg{width:min(100%,150px);height:auto}
    .st-note-visual.lotus svg{width:min(100%,230px);height:auto}
    .st-note-visual img{max-width:100%;max-height:180px;object-fit:contain}
    .st-note-context .st34-note-preview-button{margin:5px auto 0;background:#080808;border:0;max-width:270px}
    .st-note-context .st34-note-preview-label,.st-note-context .st34-note-open-mark{display:none}
    .st-note-context .st34-note-state-picker{margin:0}
    .st-note-context-tools{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
    #st34Layer .st-note-lotus-mini{display:inline-grid;place-items:center;flex:none;width:43px;height:43px;padding:0;border:0;border-radius:0;background:transparent;color:var(--lotus-color);vertical-align:middle;line-height:1}
    #st34Layer .st-note-lotus-mini svg{display:block;width:100%;height:100%;overflow:visible}
    #st34Layer .st-note-lotus-mini svg text{font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums}
    #st34Layer .st-note-mark-groups{align-items:center}
    #st34Layer .st-note-lotus-mini[hidden],#st34Layer .st-note-mark-groups[hidden],#st34Layer .st-archive-note-marks:has(>.st-note-mark-groups[hidden]),#st34Layer .st-archive-note-footer:not(:has(.st-note-mark-groups:not([hidden]),.st-note-visual-slot)){display:none!important}
    #st34Layer .st-journal-entry .st-note-lotus-mini{width:30px;height:30px}
    #st34Layer .st-note-visual-slot>.st-note-visual.lotus{width:min(100%,210px);max-width:210px;aspect-ratio:380/230;background:transparent;border:0;border-radius:0}
    #st34Layer .st-archive-note-footer .st-note-visual-slot>.st-note-visual.lotus{width:min(100%,var(--note-visual-size));max-width:var(--note-visual-size)}
    #st34Layer .st-note-visual-slot>.st-note-visual.lotus svg{width:100%;height:100%}
    .st-day-mood-chronology{display:flex;align-items:center;gap:9px;overflow-x:auto;padding:3px 1px 8px;scrollbar-width:thin}
    .st-day-mood-cell{flex:0 0 42px;display:grid;justify-items:center;gap:3px;font-size:10px;color:#aaa}
    .st-day-mood-emoji,.st-day-mood-plus{display:grid;place-items:center;width:39px;height:39px;border:1px solid currentColor;border-radius:50%;font-size:23px;background:transparent}
    .st-day-mood-emoji canvas{width:100%;height:100%}.st-day-mood-plus{color:#aaa;flex:none}
    .st-day-page .st-day-moods[hidden]{display:none!important}
    .st-note-context-tools .st34-note-state-add{min-height:28px;padding:4px 9px}
    .st-linked-event-picker>button svg{width:18px;height:18px;vertical-align:middle}
    .st-linked-event-picker>button small{vertical-align:middle}
    .st-linked-event-picker .st-day-quick[hidden]{display:none!important}
    .st-event-primary-controls,.st-note-context-tools{display:flex;align-items:flex-start;gap:6px;flex-wrap:wrap}
    .st-note-context-tools .st34-note-state-picker{margin:0}
    .st-note-context-tools .st34-note-state-add{min-width:35px;height:35px;display:inline-flex;align-items:center;justify-content:center}
    .st-note-context-tools .st34-note-state-add svg{width:18px;height:18px}
    .st-note-context-tools .st34-note-state-picker.open{flex-basis:100%}
    .st-event-primary-controls .st34-note-state-picker{margin:0}
    #st34Layer .st-note-context-tools{display:flex!important;flex-flow:row wrap;align-items:center;justify-content:flex-start;gap:7px}
    #st34Layer .st-note-context-tools[hidden]{display:none!important}
    .st-note-context-tools .st34-note-state-picker{display:contents!important}
    .st-note-context-tools .st34-note-state-picker>button,.st-note-context-tools>.st34-note-state-add{order:0;flex:0 0 auto;width:40px;height:40px;padding:4px}
    .st-note-context-tools .st34-note-state-panel,.st-note-context-tools .st-note-mood-picker,.st-note-context-tools .st-context-note-panel{order:10;flex:0 0 100%;width:100%;box-sizing:border-box;margin:2px 0}
    .st-note-context-tools .st-note-mood-picker{justify-content:flex-start;gap:8px}
    .st-note-context-tools .st-note-mood-picker button{width:clamp(37px,12vw,51px);height:clamp(37px,12vw,51px)}
    .st-context-mood-empty canvas{filter:grayscale(1);opacity:.82}
    .st-context-mood-button canvas,.st-event-history-mood canvas{display:block;width:100%;height:100%;object-fit:contain}
    .st-context-mood-button{border-color:var(--context-mood-color,#555)!important}
    #st34Layer .st-context-mood-button.st-context-mood-selected{border:1px solid var(--context-mood-color,#aaa)!important;border-radius:50%!important}
    #st34Layer .st-context-mood-button.st-context-mood-empty{border:1px dashed #555!important;border-radius:50%!important}
    #st34Layer .st-note-header-mood{width:38px;height:38px;flex:0 0 38px;cursor:default;border:0!important}
    #st34Layer .st-note-context-tools .st-context-selected-marks{display:contents}
    #st34Layer .st-note-context-tools .st-context-selected-mark{order:1;flex:0 0 40px;width:40px;height:40px;min-height:0;display:grid;place-content:center;justify-items:center;border:1px solid var(--context-accent,var(--note-accent,#777));border-radius:50%;background:#080808;color:var(--context-accent,var(--note-icon,#bbb));padding:0;gap:0}
    #st34Layer .st-context-selected-mark svg{width:18px;height:18px}#st34Layer .st-context-selected-mark small{font-size:10px;line-height:11px;color:#fff}
    #st34Layer .st-note-context-tools .st34-note-state-add.has-linked-state{border-style:solid}
    #st34Layer .st-note-context-tools .st34-note-state-add{border-radius:50%}
    #st34Layer .st-note-context-tools .st34-note-state-add:not(.st-context-mood-button)>svg{width:22px;height:22px;flex:none;stroke-width:1.8}

    .st-context-has-mood{border-color:var(--context-accent,#555)!important;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--context-accent,#555) 22%,transparent)}
    .st-event-history-mood{display:inline-block;width:38px;height:38px}
    .st-context-state-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.st-context-state-grid .st-day-split{display:flex;min-width:0;height:44px;border:1px solid #39393e;border-radius:14px;background:#202025;overflow:hidden}.st-context-state-grid .st-day-split.chosen{border-color:var(--context-accent,#ddd)}.st-context-state-grid .st-day-split-main{display:flex;align-items:center;gap:4px;flex:1;min-width:0;padding:3px 5px;background:none;color:#eee;border:0;text-align:left;font-size:11px}.st-context-state-grid .st-day-split-main span{overflow-wrap:anywhere;line-height:1.12}.st-context-state-grid .st-day-split-edit{flex:0 0 30px;border:0;border-left:1px solid #39393e;background:none;color:#ccc;padding:2px;font-size:12px}.st-context-state-grid .st-day-split-edit svg{width:16px;height:16px}
    #st34Layer .st-context-state-intensity .st-day-intensity-rail input[type=range]{position:absolute;left:0;top:0;width:100%;height:32px;min-height:0;padding:0;margin:0;appearance:none;-webkit-appearance:none;background:transparent;border:0;box-shadow:none;touch-action:pan-y;cursor:pointer}
    .st-context-state-grid[hidden]{display:none!important}
    #st34Layer .st-context-state-intensity{grid-column:1/-1;display:grid;gap:6px;margin:2px 0;padding:10px;border:1px solid var(--context-accent,var(--note-accent,#444));border-radius:14px;background:#181818;--day-accent:var(--context-accent,var(--note-accent,#aaa));--day-outline:var(--context-accent,var(--note-accent,#444))}
    #st34Layer .st-context-state-intensity .st-day-intensity-close{width:26px;height:26px;min-height:0;min-width:0;background:none;border:0;color:#999;padding:0;font-size:20px}
    #st34Layer .st-context-state-grid .st-day-split{height:38px;background:#181818}
    #st34Layer .st-context-state-grid .st-day-split-main{color:#aaa}
    #st34Layer .st-context-state-grid .st-day-split.chosen .st-day-split-main{color:#eee}
    #st34Layer .st-context-state-grid .st-day-split-main span{overflow-wrap:normal;word-break:normal;hyphens:none;font-size:clamp(9px,2.7vw,11.5px);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}

    #st34Layer .st-context-state-intensity[hidden]{display:none!important}
    .st-event-icon-choice svg,.st-event-tile-main svg,.st-entity-icon-grid svg{stroke-width:1.85;stroke-linecap:round;stroke-linejoin:round}

    .st-event-primary-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
    .st-event-primary-choices button{min-height:43px}
    .st-event-input-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.st-event-input-heading .st-day-plus{width:32px;height:32px;display:grid;place-items:center;border:1px solid #444;border-radius:50%;background:transparent;color:#eee}.st-event-input-heading svg,.st-event-tile-visibility svg{width:18px;height:18px}
    .st-event-primary-choices .st-event-icon-choice,.st-event-icon-choice{min-height:65px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:7px 4px;font-size:12px;overflow-wrap:anywhere;white-space:normal}.st-event-icon-choice svg{width:22px;height:22px;flex:none}.st-event-icon-choice[aria-pressed=true]{background:#eee;color:#111;border-color:#eee}
    .st-event-primary-choices[hidden],.st-day-tags[hidden]{display:none!important}
    .st-event-catalog-manager{display:grid;gap:10px}.st-event-catalog-manager h4{font-size:13px;margin:6px 0;color:#aaa}.st-event-management-tile{position:relative;min-width:0}.st-event-tile-main{width:100%;min-height:78px;border:1px solid #35353a;background:#1b1b20;color:#eee;border-radius:17px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:13px 4px 5px;font-size:12px;overflow-wrap:anywhere}.st-event-tile-main svg{width:23px;height:23px}.st-event-tile-visibility{position:absolute;right:2px;top:2px;width:25px;height:25px;min-height:0!important;display:grid;place-items:center;border:1px solid #555;border-radius:50%;background:#252525;color:#eee;padding:0}
    .st-event-category-form{display:grid;gap:10px}
    #st34Layer .st-state-dashboard-manager{box-sizing:border-box;margin-top:10px;padding:10px;border-radius:12px;background:#191919;display:grid;gap:8px}
    #st34Layer .st-state-dashboard-manager[hidden]{display:none!important}
    #st34Layer .st-state-dashboard-manager>b{font-size:13px;line-height:1.3;color:#eee;margin:0}
    #st34Layer .st-state-dashboard-manager .st-day-quick{gap:6px}
    #st34Layer .st-state-dashboard-manager .st-day-dashboard-done{margin-top:9px}
    #st34Layer .st-state-restore-tile{display:flex;align-items:center;gap:3px;padding:0 3px 0 10px;background:#1a1a1a;border-color:#333;color:#bdbdbd}
    #st34Layer .st-state-restore-name,#st34Layer .st-state-restore-plus{border:0;background:transparent;color:inherit;padding:0;min-width:0;font:inherit}
    #st34Layer .st-state-restore-name{min-height:34px;text-align:left;overflow-wrap:anywhere}
    #st34Layer .st-state-restore-plus{display:grid;place-items:center;width:26px;min-height:30px;flex:none}
    #st34Layer .st-day-dashboard-editing .st-day-split-main:not(:disabled){cursor:pointer}

    #st34Layer dialog.st-event-category-dialog{position:fixed;inset:0;margin:auto;width:min(calc(100% - 32px),380px);height:min(390px,calc(100dvh - 40px));max-width:none;max-height:none;box-sizing:border-box;border:1px solid #444;border-radius:22px;background:#0d0d0d;color:#eee;padding:14px;overflow:hidden;overscroll-behavior:contain}
    #st34Layer dialog.st-event-category-dialog::backdrop{background:rgba(0,0,0,.76)}
    #st34Layer dialog.st-event-category-dialog>.st-event-category-form{height:100%;min-height:0;display:grid;grid-template-rows:auto auto auto minmax(0,1fr) auto auto;gap:8px;overflow:hidden}
    #st34Layer .st-event-category-dialog h4{margin:0;font-size:14px;line-height:1.2;color:#eee}
    #st34Layer .st-event-category-dialog .st-event-category-name{display:flex;align-items:center;gap:8px;min-width:0}
    #st34Layer .st-event-category-dialog .st-event-icon-preview{margin:0;width:38px;height:38px;border-radius:10px;flex:0 0 38px}
    #st34Layer .st-event-category-dialog .st-event-icon-preview svg{width:22px;height:22px}
    #st34Layer .st-event-category-dialog .st-input{box-sizing:border-box;width:100%;min-width:0;height:36px;min-height:36px;margin:0;padding:6px 10px;border-radius:12px;font-size:16px}
    #st34Layer .st-event-category-dialog .st-entity-icon-grid{min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:34px;align-content:start;gap:5px;padding:1px 3px 2px 1px;scrollbar-width:thin;scrollbar-color:#666 transparent}
    #st34Layer .st-event-category-dialog .st-entity-icon-grid button{height:34px;min-height:34px;aspect-ratio:auto;border-radius:9px;padding:3px}
    #st34Layer .st-event-category-dialog .st-entity-icon-grid button svg{width:20px;height:20px}
    #st34Layer .st-event-category-dialog .st-event-category-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0}
    #st34Layer .st-event-category-dialog .st-event-category-actions button{width:100%;height:40px;min-height:40px;margin:0;font-size:14px;padding:6px 8px}
    #st34Layer .st-event-category-dialog .st-event-category-status{font-size:11px;line-height:1.2;color:#ff9b9b;max-height:30px;overflow:auto;margin:0}
    #st34Layer .st-event-category-dialog .st-event-category-status:empty{height:0;min-height:0}
    @media(max-height:420px){#st34Layer dialog.st-event-category-dialog{padding:10px;height:calc(100dvh - 20px)}#st34Layer dialog.st-event-category-dialog>.st-event-category-form{gap:5px}}
    .st-event-icon-preview{display:grid;place-items:center;margin:auto;width:64px;height:64px;border-radius:17px;border:1px solid #444}.st-event-icon-preview svg{width:32px;height:32px}.st-entity-icon-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}.st-entity-icon-grid button{aspect-ratio:1;min-width:0;min-height:34px;padding:4px;display:grid;place-items:center;background:#222228;color:#ddd;border:1px solid #37373a;border-radius:12px}.st-entity-icon-grid button[aria-pressed=true]{background:#eee;color:#111}.st-entity-icon-grid svg{width:23px;height:23px}.st-event-dashboard-check{display:flex;gap:8px;align-items:center;font-size:13px}.st-event-dashboard-check input{width:18px;height:18px;accent-color:white}.st-event-history-title{display:flex;align-items:center;gap:8px}.st-event-history-title svg{width:20px;height:20px}

    .st-observation-history-card .st-observation-history-primary{display:flex;gap:9px;align-items:center;min-width:0;margin:7px 0}
    .st-observation-history-primary .st-note-mark{flex:0 0 43px;width:43px;height:43px;cursor:default}.st-observation-history-primary b{flex:1;min-width:0;overflow-wrap:anywhere;font-size:15px;font-weight:600}
    .st-observation-history-score{font-size:12px;color:var(--note-icon,#aaa);white-space:nowrap}
    .st-observation-history-content[hidden],.st-observation-history-card button[hidden]{display:none!important}
    .st-observation-history-edit{display:grid;gap:10px}.st-observation-history-edit label{display:grid;gap:6px;font-size:12px;color:#aaa}.st-observation-history-edit select{width:100%;min-height:42px;color:#eee;background:#141414;border:1px solid #444;border-radius:14px;padding:8px}.st-observation-history-edit small{color:#999;font-size:11px}
    .st-observation-history-card .st34-note-text{margin:7px 0}
    /* Canonical event surface shared by Today, Events, context pickers and AI. */
    #st34Layer .st-unified-event-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;min-width:0;align-items:stretch}
    #st34Layer .st-unified-event-grid[hidden]{display:none!important}
    #st34Layer .st-unified-event-grid .st-unified-event-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;width:100%;min-width:0;min-height:70px;height:70px;max-height:70px;padding:5px 3px;background:#191919;color:#999;border:1px solid #303030;border-radius:12px;font:400 10.5px/1.15 -apple-system,BlinkMacSystemFont,"SF Pro Text",Arial,sans-serif;box-shadow:none;white-space:normal;touch-action:manipulation}
    #st34Layer .st-unified-event-grid .st-unified-event-tile>svg{width:32px;height:32px;flex:none;overflow:visible;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;color:inherit}
    #st34Layer .st-unified-event-grid .st-unified-event-tile>svg path{stroke-width:1.6}
    #st34Layer .st-unified-event-grid .st-unified-event-tile>span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;min-width:0;max-width:100%;text-align:center;font-size:10.5px;line-height:1.15;overflow-wrap:anywhere;white-space:normal}
    #st34Layer .st-unified-event-grid .st-unified-event-tile:is(.chosen,[aria-pressed=true]){--tile-selected-accent:var(--observation-accent,var(--context-selection-accent,var(--note-icon,var(--day-accent,#eee))));background:#080808;border-color:var(--tile-selected-accent);color:#eee;box-shadow:none}
    #st34Layer .st-unified-event-grid .st-unified-event-tile:is(.chosen,[aria-pressed=true])>svg{color:var(--tile-selected-accent)}
    #st34Layer .st-observation-dashboard{background:#080808;border:1px solid #303030;border-radius:20px;padding:13px;min-width:0;box-sizing:border-box}
    #st34Layer .st-observation-dashboard :is(h3,.st-event-input-heading>b){font-size:14px;font-weight:650;line-height:1.3;color:#eee}
    #st34Layer .st-observation-dashboard .st-event-input-heading{margin-bottom:11px}
    #st34Layer :is(.st-day-page,.st-context-state-grid) .st-day-split.chosen{--tile-selected-accent:var(--observation-accent,var(--context-selection-accent,var(--note-icon,var(--day-accent,#eee))));background:#080808;border-color:var(--tile-selected-accent)}
    #st34Layer :is(.st-day-page,.st-context-state-grid) .st-day-split.chosen :is(.st-day-split-main,.st-day-split-edit) svg{color:var(--tile-selected-accent)}
    #st34Layer :is(.st-day-page,.st-context-state-grid) .st-day-split.chosen .st-day-split-main span{color:#eee}
    #st34Layer .st-context-state-grid .st-day-split:not(.chosen){background:#191919;border-color:#303030}
    #st34Layer .st-note-context-tools .st-context-selected-mark{color:var(--context-selection-accent,var(--note-icon,#eee))}
    #st34Layer .st-note-context-tools .st-selected-event-mark{color:var(--context-selection-accent,var(--note-icon,#eee))}
    #st34Layer .st34-state-card.st-note-context{background:#080808;border-color:var(--note-accent,#555);padding:13px;border-radius:19px;margin:12px 0}
    #st34Layer .st34-state-card .st34-state-ico.st-note-mark{width:43px;height:43px;flex:0 0 43px;background:#080808;border:1px solid var(--note-accent,#555);color:var(--note-icon,#eee);border-radius:50%;cursor:default}
    #st34Layer .st34-state-card .st34-state-ico.st-note-mark svg{width:19px;height:19px;stroke-width:1.6}
    #st34Layer .st34-state-card .st34-state-actions button{background:#080808;border-color:#444;color:#bbb}

    #st34Layer .st-note-context-tools .st-event-selected-marks{display:contents}
    #st34Layer .st-note-context-tools .st-selected-event-mark{border-radius:12px;border-color:var(--context-accent,var(--note-accent,#777));color:var(--context-accent,var(--note-icon,#bbb));background:#080808}
    #st34Layer .st-event-selected-marks .st-selected-event-mark svg,#st34Layer .st-note-mark.event svg{width:20px;height:20px;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
    #st34Layer .st-note-context-tools .st-event-add-toggle.has-linked-state{border-style:solid}
    #st34Layer .st-note-context-tools .st-unified-event-grid{order:10;flex:0 0 100%;width:100%;box-sizing:border-box;padding:9px}
    #st34Layer .st-event-management-tile .st-unified-event-tile{padding-top:8px}
    /* One dashboard-control geometry, independent of observation glyph sizes. */
    #st34Layer button.st-dashboard-toggle{box-sizing:border-box;width:26px;height:26px;min-width:26px;min-height:26px;flex:0 0 26px;padding:0;display:grid;place-items:center;border:1px solid #484848;border-radius:50%;background:transparent;color:#bbb;box-shadow:none}
    #st34Layer button.st-dashboard-toggle[aria-expanded="true"]{border-color:#666;color:#ddd;background:#191919}
    #st34Layer .st-dashboard-toggle svg.st-dashboard-action-svg{display:block;width:15px;height:15px;stroke-width:1.6;pointer-events:none}
    #st34Layer .st-event-management-tile>button.st-event-tile-visibility{top:1px;right:1px;z-index:2;width:25px;height:25px;min-width:0;min-height:0!important;padding:0;border:0;background:transparent;color:#bbb;display:grid;place-items:center;box-shadow:none}
    #st34Layer .st-day-split-edit.st-day-dashboard-hide{width:24px;display:grid;place-items:center;padding:0;color:#bbb}
    #st34Layer .st-day-split-edit.st-day-dashboard-hide::before{display:none}
    #st34Layer .st-dashboard-action-badge{display:grid;place-items:center;width:17px;height:17px;box-sizing:border-box;border:1px solid #505050;border-radius:50%;background:#202020;color:inherit;pointer-events:none}
    #st34Layer .st-dashboard-action-badge svg.st-dashboard-action-svg{display:block;width:10px;height:10px;stroke-width:1.6;pointer-events:none}
    #st34Layer button.st-dashboard-action-label{display:inline-flex;align-items:center;justify-content:center;gap:5px}
    #st34Layer .st-dashboard-action-label svg.st-dashboard-action-svg{width:14px;height:14px;flex:none;stroke-width:1.6;pointer-events:none}
    #st34Layer .st-entity-icon-grid button{background:#191919;border-color:#303030;color:#aaa;border-radius:12px}
    #st34Layer .st-entity-icon-grid button svg,#st34Layer .st-event-icon-preview svg{stroke-width:1.6}
    #st34Layer .st-entity-icon-grid button[aria-pressed=true]{background:#080808;border-color:#eee;color:#eee}
    #st34Layer .st-event-input-card [hidden],#st34Layer .st-day-intensity-actions[hidden]{display:none!important}
    .st-event-history-row{padding:10px 0;border-bottom:1px solid rgba(255,255,255,.12)}
    .st-event-history-row small{display:block;color:#aaa;margin:4px 0}
    .st34-note-card{position:relative;border:1px solid rgba(255,255,255,.16);border-radius:24px;background:#090909;padding:17px;margin:12px 0;overflow:hidden}
    .st34-note-text{font-size:20px;line-height:1.28;color:#fff;margin:0 0 8px;white-space:pre-wrap;overflow-wrap:anywhere}
    .st-note-editor-inline{display:grid;gap:10px;margin:0 0 24px}
    .st-day-note-slot{display:grid;gap:0;min-width:0;border:1px solid color-mix(in srgb,var(--day-accent,#eee) 21%,#292929);border-radius:19px;background:#111;overflow:hidden;box-sizing:border-box}
    .st-day-page:not(.has-day-mood) .st-day-note-slot{border-color:#303030}
    body.setka-sheet-layout #st34Layer .st-day-note-slot>.st-day-note-toggle,.st-day-note-slot>.st-day-note-toggle{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;min-height:42px;padding:10px 12px;background:transparent!important;border:0!important;border-radius:0!important;color:#fff!important;text-align:center;box-sizing:border-box}
    .st-day-note-toggle b{color:#fff!important;font-weight:500}
    .st-day-note-toggle-icon{display:grid!important;place-items:center;flex:none;width:21px;height:21px;margin:0!important;color:var(--day-accent,#eee)!important}
    .st-day-note-toggle-icon svg{width:21px;height:21px}
    .st-day-note-cards{display:grid;gap:8px;min-width:0}
    .st-day-note-cards:empty{display:none}
    .st-day-note-saved{background:#080808;border:1px solid var(--observation-accent,#555);border-radius:19px;padding:13px;min-width:0;display:grid;gap:7px}
    .st-day-note-saved time{font-size:11px;line-height:1.4;color:#999}
    .st-day-note-saved p{margin:0;color:#fff;font-size:14px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
    .st-journal-note-text{white-space:pre-wrap;overflow-wrap:anywhere;color:#ddd!important;font-size:12px;line-height:1.45}
    .st-journal-note-text:not(.expanded){display:-webkit-box!important;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
    .st-journal-note-expand{display:inline-flex;align-items:center;gap:4px;border:0;background:none;color:#aaa;font-size:11px;padding:5px 0;cursor:pointer}
    .st-journal-note-expand[hidden]{display:none!important}
    .st-day-note-slot>.st-day-note-panel{background:transparent;border:0;padding:0 13px 13px;min-width:0;overflow:hidden}
    .st-day-note-slot .st-day-note-panel .st-note-editor-inline>label{display:none}
    /* Restore the shared textarea surface, border and padding unchanged. */
    .st-day-note-slot>.st-day-note-panel{box-sizing:border-box}
    .st-day-note-motion{position:relative}
    .st-day-note-reveal{min-width:0;overflow:hidden}
    .st-day-note-flight{position:absolute!important;box-sizing:border-box;z-index:12;pointer-events:none;overflow:hidden;margin:0!important}
    .st-day-note-flight p{min-width:0}
    .st-day-note-slot[data-saving-note] .st-day-note-toggle{pointer-events:none}
    .st-day-note-slot .st-day-note-panel .st-note-editor-inline{border:0!important;background:transparent;padding:0;box-shadow:none}
    .st-day-note-slot[data-open="true"] .st-day-note-toggle-icon{transform:rotate(45deg)}
    .st-day-note-toggle-icon{transition:transform .22s}
    @media(prefers-reduced-motion:reduce){.st-day-note-toggle-icon{transition:none}}
    .st-day-note-panel[hidden]{display:none!important}
    .st-day-note-panel .st-note-editor-inline{margin:0;min-width:0}
    .st-day-note-panel .st-note-editor-inline textarea{scroll-margin-block:12px}

    .st-note-editor-inline label{font-size:12px;color:rgba(255,255,255,.64)}
    .st-note-editor-inline textarea{min-height:106px;width:100%;box-sizing:border-box;resize:vertical}
    .st-note-editor-inline .st-row>.st-primary{width:100%;min-height:44px}
    .st-notes-feed-heading{font-size:15px;font-weight:550;margin:4px 0 8px;color:rgba(255,255,255,.78)}
    .st-notes-list{min-width:0}
    .st-archive-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:9px 0}
    .st-archive-heading h3{margin:0!important;font-size:15px}
    .st-archive-controls{display:flex;gap:6px;flex:none}
    .st-archive-icon{display:grid;place-items:center;width:34px;height:34px;border:1px solid #444;border-radius:11px;background:#101010;color:#bbb;padding:0;touch-action:manipulation;font:inherit}
    .st-archive-icon[aria-pressed="true"]{border-color:#aaa;color:#fff;background:#242424}
    .st-archive-icon svg{width:19px;height:19px;display:block}
    .st-archive-calendar{margin:8px 0 14px;padding:10px 0;color:#ddd;touch-action:pan-y}
    .st-archive-calendar[hidden]{display:none!important}
    .st-archive-month{display:flex;align-items:center;justify-content:space-between;gap:5px;margin-bottom:10px}
    .st-archive-month b{font-size:14px;text-transform:capitalize}
    .st-archive-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
    .st-archive-weekday{text-align:center;color:#888;font-size:10px;padding:4px 0}
    .st-archive-date{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:40px;min-width:0;border:1px solid transparent;border-radius:10px;background:transparent;color:#777;font:inherit;font-size:13px;padding:3px 0}
    .st-archive-date.has-marks{color:#eee}
    .st-archive-date[aria-current="date"]{border-color:#555}
    .st-archive-date[aria-pressed="true"]{background:#242424;border-color:#aaa;color:#fff}
    .st-archive-dots{display:flex;align-items:center;justify-content:center;gap:2px;min-height:7px;max-width:100%}
    .st-archive-dots i{width:4px;height:4px;border-radius:50%;flex:none}
    .st-archive-dots small{font-size:8px;line-height:8px}
    .st-archive-selected{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:9px;font-size:12px;color:#ccc}
    .st-archive-today{width:auto;padding:0 10px}
    .st-notes-list[data-columns="2"],.st-notes-list[data-columns="4"]{display:grid;gap:7px;align-items:stretch;grid-template-columns:repeat(var(--archive-cols),minmax(0,1fr))}
    .st-notes-list[data-columns]>.st-empty,.st-notes-list[data-columns]>.st-secondary,.st-notes-list[data-columns]>.st-archive-expanded{grid-column:1/-1}
    .st-archive-note-tile{display:flex;flex-direction:column;align-self:stretch;gap:7px;min-width:0;min-height:104px;margin:0;padding:8px;border:1px solid var(--note-accent,#555);border-radius:14px;background:#090909;overflow-wrap:anywhere}
    .st-archive-note-tile .st-archive-open{display:flex;flex-direction:column;gap:6px;width:100%;min-width:0;text-align:left;padding:0;border:0;background:transparent;color:#eee;font:inherit;cursor:pointer}
    .st-archive-note-meta{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-height:25px;font-size:10px;color:#aaa}
    .st-archive-note-tile .st-note-mood{width:25px;height:25px}
    .st-archive-note-excerpt{font-size:12px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
    .st-archive-note-footer{margin-top:auto;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-end;gap:6px;min-width:0}
    .st-archive-note-footer:empty,.st-archive-note-marks:empty{display:none}
    .st-archive-note-tile .st-note-mark-groups{gap:4px;margin:0;justify-content:center;align-items:flex-end}
    .st-archive-note-tile .st-note-mark-group{gap:3px;justify-content:center;align-items:flex-end}
    #st34Layer .st-archive-note-tile{--archive-mark-size:25px;--archive-state-icon:11px;--archive-event-icon:12px;--archive-event-radius:7px}
    #st34Layer .st-archive-note-tile .st-note-mark{width:var(--archive-mark-size);height:var(--archive-mark-size);min-width:0;min-height:0;flex:none;box-sizing:border-box;border-radius:50%;padding:0}
    #st34Layer .st-archive-note-tile .st-note-mark.event{border-radius:var(--archive-event-radius)}
    #st34Layer .st-archive-note-tile .st-note-mark svg{width:var(--archive-state-icon);height:var(--archive-state-icon);max-width:100%;display:block}
    #st34Layer .st-archive-note-tile .st-note-mark.event svg{width:var(--archive-event-icon);height:var(--archive-event-icon)}
    .st-archive-note-tile .st-note-mark small{font-size:8px;line-height:8px}
    .st-archive-note-tile .st-note-mark span{font-size:12px!important}
    .st-notes-list[data-columns="4"] .st-archive-note-tile{padding:5px;gap:5px;min-height:78px;border-radius:10px}
    .st-notes-list[data-columns="4"] .st-archive-note-meta{font-size:9px;gap:2px;min-height:21px}
    .st-notes-list[data-columns="4"] .st-archive-note-footer{gap:5px}
    .st-notes-list[data-columns="4"] .st-archive-note-tile .st-note-mood{width:21px;height:21px}
    .st-notes-list[data-columns="4"] .st-archive-note-excerpt{font-size:10px;-webkit-line-clamp:3}
    #st34Layer .st-notes-list[data-columns="4"] .st-archive-note-tile{--archive-mark-size:20px;--archive-state-icon:9px;--archive-event-icon:9.3px;--archive-event-radius:5.6px}
    .st-notes-list[data-columns="4"] .st-archive-note-tile .st-note-mark small{font-size:7px;line-height:7px}
    #st34Layer .st-event-input-card>.st-primary[hidden],#st34Layer .st-states-quick .st-day-state-card>.st-primary[hidden]{display:none!important}
    #st34Layer .st-archive-note-tile .st-note-lotus-mini{width:32px;height:32px}
    #st34Layer .st-notes-list[data-columns="4"] .st-archive-note-tile .st-note-lotus-mini{width:28px;height:28px}
    /* Identical circular viewport for every saved visual, without stretching the original content. */
    #st34Layer .st-note-visual-slot{--note-visual-size:120px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:0;min-width:0;margin-top:8px}
    #st34Layer .st-archive-note-footer .st-note-visual-slot{--note-visual-size:76px;margin-top:0}
    #st34Layer .st-notes-list[data-columns="4"] .st-archive-note-footer .st-note-visual-slot{--note-visual-size:48px}
    #st34Layer .st-note-visual-slot>.st34-note-preview-button,#st34Layer .st-note-visual-slot>.st-note-visual{display:grid;place-items:center;position:relative;width:min(100%,var(--note-visual-size));max-width:var(--note-visual-size);height:auto;aspect-ratio:1;box-sizing:border-box;margin:0;min-width:0;padding:0;background:#050505;border:1px solid #292929;border-radius:50%;overflow:hidden}
    #st34Layer .st-note-visual-slot>.st-note-visual.footprint{border:0;background:transparent;--footprint-bg:#090909}
    #st34Layer .st-note-visual-slot .st34-note-preview,#st34Layer .st-note-visual-slot .st-note-visual img,#st34Layer .st-note-visual-slot .st-note-visual svg{display:block;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;aspect-ratio:auto;min-width:0}
    #st34Layer .st-note-visual-slot .st-note-visual.lotus svg{width:90%;height:90%}
    #st34Layer .st-note-visual-slot .st-note-visual>small{position:absolute;bottom:5%;font-size:8px;color:#ddd;background:#0009;border-radius:5px;padding:1px 3px}
    #st34Layer .st-note-visual-slot .st34-note-preview-label,#st34Layer .st-note-visual-slot .st34-note-open-mark{display:none}
    .st-archive-note-tile .st34-note-no-preview{font-size:10px;text-align:center}
    .st-archive-expanded>.st-secondary{height:32px;font-size:12px;margin:0}
    .st-archive-expanded>.st34-note-card{margin:6px 0}

    .st34-note-meta{font-size:11px;line-height:1.45;color:rgba(255,255,255,.42);margin-bottom:14px}
    .st34-note-header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px}
    .st34-note-date{font-size:11px;line-height:1.45;color:rgba(255,255,255,.52);min-width:0;overflow-wrap:anywhere}
    .st34-note-actions{display:flex;flex:none;justify-content:flex-end;gap:6px;margin:0}
    .st34-note-actions[hidden]{display:none}
    .st34-note-actions button{width:36px;height:36px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.14);background:#141414;color:#bdbdbd;border-radius:12px;padding:0;touch-action:manipulation}
    .st34-note-actions svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
    .st34-note-actions button:active{color:#fff;background:#252525}
    .st34-note-edit-field{width:100%;box-sizing:border-box;min-height:100px}
    .st34-note-edit{display:grid;gap:8px;margin-bottom:12px}
    .st34-note-preview-button{display:block;width:100%;border:0;background:#000;padding:0;border-radius:18px;overflow:hidden;position:relative;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    .st34-note-preview-button:active{transform:scale(.992)}
    .st34-note-preview{display:block;width:100%;aspect-ratio:1.42/1;background:#000}
    .st34-note-preview-label{padding:9px 4px 1px;text-align:center;font-size:9px;letter-spacing:.12em;color:rgba(255,255,255,.32)}
    .st34-note-open-mark{position:absolute;right:12px;bottom:12px;height:30px;padding:0 11px;border:1px solid rgba(255,255,255,.25);border-radius:15px;background:rgba(0,0,0,.62);display:flex;align-items:center;color:#fff;font-size:10px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
    .st34-note-no-preview{border:1px dashed rgba(255,255,255,.13);border-radius:18px;padding:22px;text-align:center;color:rgba(255,255,255,.3);font-size:11px}
  `;
  style.textContent+="\n    /* Today background: decorative only, no data changes or additional renderer. */\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg]:not([data-today-bg=\"classic\"]),.st-day-bg-preview[data-today-bg]:not([data-today-bg=\"classic\"]){isolation:isolate;background-color:#090a0d;background-repeat:no-repeat}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"atmosphere\"],.st-day-bg-preview[data-today-bg=\"atmosphere\"]{background-image:radial-gradient(ellipse 95% 29% at 12% 8%,var(--bg-a),transparent 95%),radial-gradient(ellipse 92% 28% at 88% 29%,var(--bg-b),transparent 95%),radial-gradient(ellipse 100% 32% at 16% 52%,var(--bg-c),transparent 95%),radial-gradient(ellipse 96% 28% at 90% 75%,var(--bg-d),transparent 95%),radial-gradient(ellipse 92% 26% at 25% 96%,var(--bg-e),transparent 95%)}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"horizon\"],.st-day-bg-preview[data-today-bg=\"horizon\"]{background-image:radial-gradient(circle 45px at 78% 90px,var(--bg-sun) 96%,transparent 100%),radial-gradient(ellipse 95% 190px at 78% 90px,var(--bg-a),transparent 90%),radial-gradient(ellipse 120% 270px at -18% 365px,var(--bg-b) 63%,transparent 64%),radial-gradient(ellipse 115% 245px at 118% 445px,var(--bg-c) 65%,transparent 66%),radial-gradient(ellipse 120% 260px at 5% 585px,var(--bg-d) 67%,transparent 68%),linear-gradient(180deg,var(--bg-e),transparent 75%);background-size:100% 660px;background-repeat:repeat-y}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"glass\"],.st-day-bg-preview[data-today-bg=\"glass\"]{background-image:radial-gradient(ellipse 90% 26% at 75% 14%,var(--bg-a),transparent 90%),radial-gradient(ellipse 100% 30% at 10% 44%,var(--bg-c),transparent 95%),radial-gradient(ellipse 100% 35% at 85% 85%,var(--bg-e),transparent 95%)}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"glass\"] .st-day-card,#st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"glass\"] .st-day-note-slot{background:linear-gradient(135deg,var(--bg-glass-a),var(--bg-glass-b) 55%,#11111185);box-shadow:inset 0 1px 0 #ffffff0b}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"flows\"],.st-day-bg-preview[data-today-bg=\"flows\"]{background-image:radial-gradient(ellipse 100% 36% at -15% 11%,transparent 50%,var(--bg-a) 62%,transparent 78%),radial-gradient(ellipse 105% 36% at 112% 34%,transparent 49%,var(--bg-b) 62%,transparent 79%),radial-gradient(ellipse 110% 34% at -12% 57%,transparent 47%,var(--bg-c) 60%,transparent 77%),radial-gradient(ellipse 110% 33% at 110% 77%,transparent 48%,var(--bg-d) 61%,transparent 78%),radial-gradient(ellipse 95% 22% at 20% 97%,var(--bg-e),transparent 90%)}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"atmosphere\"] .st-day-card,#st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"horizon\"] .st-day-card,#st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"flows\"] .st-day-card{background:rgba(17,17,17,.62)}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"atmosphere\"] .st-day-note-slot,#st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"horizon\"] .st-day-note-slot,#st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"flows\"] .st-day-note-slot{background:rgba(17,17,17,.62)}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-bg-motion=\"true\"]:not([data-today-bg=\"classic\"])::before,.st-day-bg-preview[data-bg-motion=\"true\"]:not([data-today-bg=\"classic\"])::before{content:\"\";position:absolute;z-index:-1;pointer-events:none;inset:0 0 auto;height:min(420px,100%);background:radial-gradient(ellipse at 65% 36%,var(--bg-b),transparent 68%);animation:setka-today-bg-breathe 12s ease-in-out infinite alternate}\n    @keyframes setka-today-bg-breathe{from{opacity:.15;transform:translateY(0)}to{opacity:.75;transform:translateY(12px)}}\n    @media(prefers-reduced-motion:reduce){#st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-bg-motion=\"true\"]::before,.st-day-bg-preview[data-bg-motion=\"true\"]::before{animation:none!important;opacity:.2;transform:none}}\n    .st-day-bg-options{display:grid;gap:10px;min-width:0;margin:8px 0 14px;padding:12px;border:1px solid #393939;border-radius:18px;background:#101010}\n    .st-day-bg-options h3{margin:0;font-size:15px;color:#eee}\n    .st-day-bg-options p{margin:0;color:#aaa;font-size:11px;line-height:1.45}\n    .st-day-bg-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}\n    .st-day-bg-choices button{display:grid;gap:5px;align-content:center;min-height:56px;padding:7px;border:1px solid #444;border-radius:12px;background:#171717;color:#ddd;font:12px system-ui;text-align:left}\n    .st-day-bg-choices button[aria-pressed=\"true\"]{border-color:#e5e5e5;background:#292929;color:#fff}\n    .st-day-bg-choices i{height:14px;border-radius:6px;background:#222;display:block}\n    .st-day-bg-choices [data-bg-choice=\"atmosphere\"] i{background:radial-gradient(ellipse at 20% 30%,#8d9dc7,transparent 65%),radial-gradient(ellipse at 80% 75%,#507d68,transparent 65%),#171b23}\n    .st-day-bg-choices [data-bg-choice=\"horizon\"] i{background:radial-gradient(circle at 70% 25%,#e5bd86 8%,transparent 10%),radial-gradient(ellipse at 25% 100%,#81647d 48%,transparent 50%),#242c3c}\n    .st-day-bg-choices [data-bg-choice=\"glass\"] i{background:linear-gradient(130deg,#222a40,#705e84,#283e3a)}\n    .st-day-bg-choices [data-bg-choice=\"flows\"] i{background:linear-gradient(135deg,#171a28 20%,#557f85 35%,#171a28 52%,#8d729f 66%,#171a28 85%)}\n    .st-day-bg-options label{display:grid;gap:4px;font-size:12px;color:#ddd}\n    .st-day-bg-options output{font-variant-numeric:tabular-nums;color:#ccc}\n    .st-day-bg-options .st-bg-motion{display:flex;justify-content:space-between;align-items:center;min-height:34px}\n    .st-day-bg-options .st-bg-motion input{width:20px;height:20px;accent-color:#bda9e4}\n    .st-day-bg-preview{min-height:150px;position:relative;display:grid;justify-items:center;align-content:center;gap:12px;padding:10px;background:#090a0d;border:1px solid #343434;border-radius:13px;overflow:hidden}\n    .st-day-bg-preview[data-today-bg=\"horizon\"]{background-size:100% 240px;background-image:radial-gradient(circle 20px at 75% 32px,var(--bg-sun) 96%,transparent 100%),radial-gradient(ellipse 100% 110px at 10% 145px,var(--bg-b) 62%,transparent 63%),radial-gradient(ellipse 110% 100px at 100% 183px,var(--bg-d) 66%,transparent 67%),linear-gradient(180deg,var(--bg-a),transparent)}\n    .st-day-bg-preview-orb{width:58px;aspect-ratio:1;border:1px solid #c6c7d0;border-radius:50%;background:radial-gradient(circle at 40% 35%,#4b545d,#12151c 70%);display:grid;place-items:center;color:#ddd;font-size:22px}\n    .st-day-bg-preview-row{display:flex;gap:5px;width:100%}\n    .st-day-bg-preview-row span{flex:1;min-width:0;border:1px solid #777;border-radius:9px;background:#111c;padding:8px 2px;text-align:center;font-size:10px;color:#eee}\n    .st-day-bg-preview[data-today-bg=\"glass\"] .st-day-bg-preview-row span{background:linear-gradient(135deg,var(--bg-glass-a),var(--bg-glass-b),#111c)}\n    .st-day-bg-preview-row span:nth-child(1){border-color:#f4d45d}.st-day-bg-preview-row span:nth-child(2){border-color:#4fd39a}.st-day-bg-preview-row span:nth-child(3){border-color:#c45cff}\n\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg]:not([data-today-bg=\"classic\"]) > .st-wrap,\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg]:not([data-today-bg=\"classic\"]) > .st-wrap > .st-today-header,\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg]:not([data-today-bg=\"classic\"]) > .st-wrap > #stBody{background:transparent}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg]:not([data-today-bg=\"classic\"]) .st-today-tool{background:rgba(10,10,10,.40)}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg]:not([data-today-bg=\"classic\"]) .st-day-card,\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg]:not([data-today-bg=\"classic\"]) .st-day-note-slot{background:rgba(17,17,17,.62)}\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"glass\"] .st-day-card,\n    #st34Layer:has(> .st-wrap > #stBody.st-day-page:not(.st-journal-page):not(.st-section-front-hidden))[data-today-bg=\"glass\"] .st-day-note-slot{background:linear-gradient(135deg,var(--bg-glass-a),var(--bg-glass-b) 55%,#11111185)}\n    .st-day-guide .st-day-bg-tab{display:flex;justify-content:space-between;align-items:center;width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #535353;border-radius:14px;background:#181818;color:#eee;font:600 14px system-ui;min-height:44px}\n    .st-day-bg-tab[aria-expanded=\"true\"]{border-color:#ddd;background:#232323}\n    .st-day-bg-options[hidden]{display:none!important}\n\n    /* Actual observation tiles only: preserve the existing per-record accent, count, icon and border. */\n    #st34Layer #stBody.st-day-page .st-day-split:not(.chosen),\n    #st34Layer #stBody.st-day-page .st-day-tags .st-unified-event-tile:not(.chosen){background:rgba(8,8,8,.32)}\n    #st34Layer #stBody.st-day-page .st-day-split.chosen,\n    #st34Layer #stBody.st-day-page .st-day-tags .st-unified-event-tile.chosen{background:#080808;background:color-mix(in srgb,var(--observation-accent,#eeeeee) var(--today-mark-fill,17%),transparent)}\n    .st-day-bg-preview-row .st-bg-sample-mark{background:rgba(8,8,8,.32);border-color:#777}\n    .st-day-bg-preview-row .st-bg-sample-mark.is-marked{background:color-mix(in srgb,var(--sample-accent) var(--today-mark-fill,17%),transparent);border-color:var(--sample-accent)}\n    .st-day-bg-preview[data-today-bg=\"glass\"] .st-day-bg-preview-row .st-bg-sample-mark{background:rgba(8,8,8,.32)}\n    .st-day-bg-preview[data-today-bg=\"glass\"] .st-day-bg-preview-row .st-bg-sample-mark.is-marked{background:color-mix(in srgb,var(--sample-accent) var(--today-mark-fill,17%),transparent)}\n";
  document.head.appendChild(style);

  function action(c,title,sub,fn){
    const b=document.createElement("button");b.className="st-action";
    b.innerHTML=`<b>${esc(title)}</b><span>${esc(sub||"")}</span>`;
    b.onclick=fn;c.appendChild(b);return b;
  }
  function simpleCard(c,title,body){
    const d=document.createElement("div");d.className="st34-user-insight";
    d.innerHTML=`<h3>${esc(title)}</h3><p>${esc(body)}</p>`;c.appendChild(d);return d;
  }
  function sessionDuration(s){
    const measured=Number(s.measuredActiveMs)||0,after=Number(s.afterFeedbackActiveMs)||0;
    if(measured+after>0)return measured+after;
    const start=Date.parse(s.startedAt||0),end=Date.parse(s.endedAt||s.startedAt||0);
    return Number.isFinite(start)&&Number.isFinite(end)?Math.max(0,end-start):0;
  }
  function daypart(date){
    const h=new Date(date).getHours();
    if(h<6)return"ночью";if(h<12)return"утром";if(h<18)return"днём";return"вечером";
  }
  function usableSessions(){return C.getData().sessions.filter(s=>s.startedAt)}
  function current(){return C.getActiveSession()}


  function openNoteMoment(n){
    const replay=window.__SETKA_NOTE_REPLAY_V34__?.replayOf(n);
    if(!replay?.config||replay.unavailable)return;
    C.hideLayer();
    Setka.openConfig?.(clone(replay.config),{type:"memory",id:n.id,patternId:replay.pid,patternVersion:n.replaySnapshot?.patternVersion||n.patternVersion,schemaVersion:n.replaySnapshot?.schemaVersion,communityId:n.communityId||null,noteId:n.id,frame:replay.frame});
  }

  function historyActions(header,noun){
    const controls=document.createElement("div");controls.className="st34-note-actions";
    const btn=(label,path)=>{const b=document.createElement("button");b.type="button";b.setAttribute("aria-label",label);b.title=label;b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';controls.appendChild(b);return b};
    const pencil=btn("Редактировать "+noun,'<path d="m15 5 4 4M4 20l4-.8L20 7a2.8 2.8 0 0 0-4-4L4.8 15.8 4 20Z"/>');
    const trash=btn("Удалить "+noun,'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/>');
    header.appendChild(controls);return {controls,pencil,trash};
  }
  function applyObservationCardTheme(card,mood,color=null){const hasMood=[1,2,3,4,5].includes(mood),accent=hasMood?(color||dayMoodColor(mood)):"#555";card.style.setProperty("--note-accent",accent);card.style.setProperty("--note-icon",hasMood?accent:"#eee")}
  C.applyObservationCardTheme=applyObservationCardTheme;
  function historyFrame(parent,{kind,at,day,dateOnly=false,mood=null,color=null,ai=null,title,path,intensity=null,cycleRecord=null}){
    const card=document.createElement("article");card.className="st34-note-card st-note-context st-observation-history-card";card.dataset.kind=kind;
    applyObservationCardTheme(card,mood,color);
    const header=document.createElement("div");header.className="st34-note-header";card.append(header);
    if(mood!=null){const face=document.createElement("span");face.className="st-note-mood st-note-header-mood";contextMoodArt(face,mood,true);header.append(face)}
    const time=document.createElement("time");time.className="st34-note-date";time.dateTime=dateOnly&&day?day:at||"";time.textContent=dateOnly&&day?dayDate(day).toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"}):dt(at);header.append(time);
    if(ai?.kind==="personal_ai")header.append(aiNoteBadge(ai.author));
    const actions=historyActions(header,kind==="event"?"событие":"отметку состояния");
    const content=document.createElement("div");content.className="st-observation-history-content";card.append(content);
    const main=document.createElement("div");main.className="st-observation-history-primary";
    const symbol=document.createElement("span");symbol.className="st-note-mark"+(kind==="event"?" event":"");symbol.innerHTML=dayIcon(path);main.append(symbol);
    const name=document.createElement("b");name.textContent=title;main.append(name);
    if(kind==="state"){const value=document.createElement("span");value.className="st-observation-history-score";value.textContent=Number.isInteger(intensity)?intensity+"/10":"Без оценки";main.append(value)}
    content.append(main);parent.append(card);return {card,content,main,cycleRecord,...actions}
  }
  function historyContext(content,{notes=[],states=[],events=[],cycleRecord=null}={}){
    for(const n of notes){if(!n?.text)continue;const text=document.createElement("p");text.className="st34-note-text";text.textContent=n.text;content.append(text)}
    renderContextMarks(content,{states,events,cycleRecord})
  }
  function historyEditor(frame,build){
    frame.pencil.onclick=()=>{if(frame.card.querySelector(".st-observation-history-edit"))return;const form=document.createElement("form");form.className="st-observation-history-edit";frame.content.hidden=true;frame.controls.hidden=true;frame.card.append(form);
      const close=()=>{form.remove();frame.content.hidden=false;frame.controls.hidden=false};build(form,close)
    };
  }
  function historyEditActions(form,close,save){const actions=document.createElement("div");actions.className="st-row";const cancel=document.createElement("button"),done=document.createElement("button");cancel.type="button";cancel.className="st-secondary";cancel.textContent="Отмена";cancel.onclick=close;done.type="submit";done.className="st-primary";done.textContent="Сохранить";actions.append(cancel,done);form.append(actions);form.onsubmit=async e=>{e.preventDefault();if(done.disabled)return;done.disabled=true;try{if(await save()!==false)close()}catch(e){C.inlineStatus(form,e.message||"Не удалось сохранить.","error")}finally{done.disabled=false}}}
  async function saveHistoryChange(root){C.save();if(C.whenSaved&&!await C.whenSaved()){C.inlineStatus(root,"Не удалось подтвердить сохранение на устройстве.","error");return false}window.dispatchEvent(new Event("setka:v34-sync-request"));return true}
  function historyDelete(frame,noun,mutate,refresh){frame.trash.onclick=async()=>{if(!await C.noteDeleteConfirm(frame.card,{title:"Удалить "+noun+"?",body:"Удалится только эта отметка. Другие связанные записи останутся в истории.",accept:"Удалить"}))return;if(!frame.card.isConnected)return;if(mutate()===false){C.inlineStatus(frame.card,"Эту отметку нельзя изменить здесь.","error");return}if(await saveHistoryChange(frame.card))refresh()}}
  function stateRefs(ids,d=C.getData()){const set=new Set(ids||[]);return C.stateObservations(d).filter(x=>set.has(x.id)).map(x=>({id:x.symptomId,name:d.symptoms.find(s=>s.id===x.symptomId)?.name||x.label||"Состояние",intensity:x.intensity}))}
  function noteForState(x,d=C.getData()){return d.notes.filter(n=>n.id===x.noteId||(n.stateCheckinIds||[]).includes(x.id))}
  function eventContext(e,d=C.getData()){
    const note=e.source==="note"?d.notes.find(n=>n.id===e.sourceId):e.noteId?d.notes.find(n=>n.id===e.noteId):null;
    const check=e.source==="state"?C.stateObservations(d).find(x=>x.id===e.sourceId):null;
    const notes=note?[note]:check?noteForState(check,d):[];
    const states=note?noteMarks(note).states:check?stateRefs([check.id],d):stateRefs(e.stateCheckinIds,d);
    const mood=e.source==="event"?e.mood:note?noteMood(note):check?.linkedMoodV1??null;
    const day=observationDayOf(e),period=observationPeriod(dayRows(d).get(day),e,"event",false);
    const displayMood=mood??period?.payload.value??null;
    return {notes,states,mood:mood??null,displayMood,color:displayMood==null?"#555":dayMoodColor(displayMood),owner:note||check,ai:e.aiOriginV1||note?.aiOriginV1||check?.aiOriginV1};
  }
  function isLockedNote(n){return !!(n?.publicPublished||["pending","published"].includes(n?.publicModerationStatus))}
  function writePrimaryEvent(e,patch){
    const d=C.getData(),old=(d.events||[]).filter(x=>x.type==="day_context_v1"&&x.payload?.occurrenceId===e.id).sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt)).at(-1);
    if(e.source==="day"){
      const source=d.events.find(x=>x.id===e.id);if(!source)return false;
      C.recordEvent("day_context_v1",{...source.payload,selected:false,replacesEventId:e.id},false);
      if(patch.selected===false)return true;
      return !!C.recordEvent("day_context_v1",{...source.payload,key:e.key,label:e.label,occurrenceId:e.id,quick:true,selected:true,observedAt:e.observedAt,...patch},false)
    }
    if(!old)return false;return !!C.recordEvent("day_context_v1",{...old.payload,...patch,occurrenceId:e.id},false)
  }
  function updateEventLink(e,choice){
    const d=C.getData(),owner=e.source==="note"?d.notes.find(x=>x.id===e.sourceId):d.checkins.find(x=>x.id===e.sourceId);
    if(!owner||isLockedNote(owner))return false;
    const old=(owner.linkedEventsV1||[]).find(x=>x.key===e.key);if(!old)return false;
    if(choice&&choice.key!==e.key&&(owner.linkedEventsV1||[]).some(x=>x.key===choice.key))return false;
    owner.linkedEventsV1=(owner.linkedEventsV1||[]).flatMap(x=>x.key===e.key?(choice?[{...x,key:choice.key,label:choice.label}]:[]):[x]);owner.updatedAt=new Date(Math.max(Date.now(),(Date.parse(owner.updatedAt)||0)+1)).toISOString();return true
  }
  function renderEventHistoryCard(parent,e,refresh){
    const info=eventDisplay(e.key,e.label),ctx=eventContext(e);
    const frame=historyFrame(parent,{kind:"event",at:e.observedAt,day:observationDayOf(e),dateOnly:scopeOf(e)==="day"||ctx.ai?.timePrecision==="date",mood:ctx.displayMood,color:ctx.color,ai:ctx.ai,title:info.label,path:info.path,cycleRecord:e});
    historyContext(frame.content,{...ctx,cycleRecord:frame.cycleRecord});
    const primary=e.source==="event"||e.source==="day";
    if(!primary&&isLockedNote(ctx.owner)){frame.pencil.hidden=frame.trash.hidden=true;return frame.card}
    historyDelete(frame,"событие",()=>primary?writePrimaryEvent(e,{selected:false}):updateEventLink(e,null),refresh);
    historyEditor(frame,(form,close)=>{
      const label=document.createElement("label");label.textContent="Событие";const select=document.createElement("select");select.className="st-input";const catalog=new Map(linkedEventCatalog(C.getData()).map(([key,label])=>[key,label]));if(!catalog.has(e.key))catalog.set(e.key,info.label);
      for(const [key,name] of catalog){const opt=document.createElement("option");opt.value=key;opt.textContent=name;select.append(opt)}select.value=e.key;label.append(select);form.append(label);
      let mood=ctx.mood;const tools=document.createElement("div");tools.className="st-note-context-tools";form.append(tools);C.mountLinkedMoodPicker(tools,()=>mood,v=>{mood=v;return true});
      historyEditActions(form,close,async()=>{const d=C.getData(),choice={key:select.value,label:catalog.get(select.value)};if(!choice.label)return false;
        if(primary){if(!writePrimaryEvent(e,{...choice,mood,selected:true}))return false}
        else {if(!updateEventLink(e,choice))return false;const owner=e.source==="note"?d.notes.find(x=>x.id===e.sourceId):d.checkins.find(x=>x.id===e.sourceId);if(owner&&mood!==ctx.mood){if(e.source==="note"){owner.noteMoodV1=mood;owner.noteMoodAtV1=owner.observedAt;owner.noteMoodOffsetV1=owner.localOffsetMinutes}else owner.linkedMoodV1=mood}}
        if(await saveHistoryChange(form)){refresh();return true}return false
      });
      if(ctx.notes.length||ctx.states.length){const hint=document.createElement("small");hint.textContent="Связанные записи остаются в общей истории.";form.append(hint)}
    });
    return frame.card
  }
  function stateHistoryContext(x,d=C.getData()){
    const notes=noteForState(x,d),primary=window.SetkaObservationsV1.primaryEventObservations(d).filter(e=>e.stateCheckinIds.includes(x.id));
    const events=new Map();for(const e of [...(x.linkedEventsV1||[]),...notes.flatMap(n=>n.linkedEventsV1||[]),...primary])events.set(e.key,e);
    const mood=x.linkedMoodV1??notes.map(noteMood).find(v=>v!=null)??primary.map(e=>e.mood).find(v=>v!=null)??null,day=observationDayOf(x),period=observationPeriod(dayRows(d).get(day),x,"state",false);
    const displayMood=mood??period?.payload.value??null;
    return {notes,events:[...events.values()],mood,displayMood,color:displayMood==null?"#555":dayMoodColor(displayMood),ai:x.aiOriginV1||x.event?.payload?.aiOriginV1||notes[0]?.aiOriginV1};
  }
  C.stateHistoryMood=x=>x?stateHistoryContext(x).displayMood:null;
  function renderStateHistoryCard(parent,x,s,refresh){
    const ctx=stateHistoryContext(x),frame=historyFrame(parent,{kind:"state",at:x.observedAt,day:observationDayOf(x),dateOnly:scopeOf(x)==="day"||ctx.ai?.timePrecision==="date",mood:ctx.displayMood,color:ctx.color,ai:ctx.ai,title:s.name,path:C.personalStateArt?.(s.name)?.[1]||"M3 12h4l3-6 4 12 3-6h4",intensity:x.intensity,cycleRecord:x});
    historyContext(frame.content,{...ctx,cycleRecord:frame.cycleRecord});
    const editable=!["pre","post"].includes(x.phase)&&!ctx.notes.some(isLockedNote);
    frame.pencil.hidden=frame.trash.hidden=!editable;
    if(!editable)return frame.card;
    const remove=()=>{const d=C.getData();if(x.source==="note"){const n=d.notes.find(n=>n.id===x.noteId);return n?changeNoteState(n,{name:s.name,stateId:s.id,remove:true}):false}
      return !!C.recordEvent("day_state_v1",{symptomId:s.id,label:s.name,day:observationDayOf(x),selected:false,observation:true,action:"remove",...(x.event?{replacesEventId:x.id}:{replacesCheckId:x.id}),observedAt:x.observedAt,localOffsetMinutes:x.localOffsetMinutes},false)
    };
    historyDelete(frame,"отметку состояния",remove,refresh);
    historyEditor(frame,(form,close)=>{
      let value=x.intensity??null;
      const editor=document.createElement("div");editor.className="st-day-inline st-day-intensity-editor st-context-state-intensity";editor.innerHTML='<div class="st-day-intensity-head"><b>'+esc(s.name)+'</b><output></output></div><div class="st-day-intensity-rail"><div class="st-day-intensity-track"></div><div class="st-day-intensity-dots"></div><div class="st-day-intensity-thumb-lane"><div class="st-day-intensity-thumb"></div></div><input type="range" min="0" max="10" step="1" aria-label="Интенсивность"></div><div class="st-day-intensity-labels"><span>Слабо</span><span>Очень сильно</span></div>';
      form.append(editor);const rail=editor.querySelector(".st-day-intensity-rail"),range=rail.querySelector("input"),out=editor.querySelector("output"),dots=rail.querySelector(".st-day-intensity-dots");range.value=String(value??5);for(let i=0;i<=10;i++)dots.append(document.createElement("i"));function paint(){out.textContent=value===null?"—":value+"/10";rail.style.setProperty("--intensity-progress",Number(range.value)*10+"%");[...dots.children].forEach((dot,i)=>dot.classList.toggle("lit",value!==null&&i<=value))}range.oninput=()=>{value=Number(range.value);paint()};paint();
      const unrated=document.createElement("button");unrated.type="button";unrated.className="st-secondary";unrated.textContent="Без оценки";unrated.onclick=()=>{value=null;paint()};form.append(unrated);
      historyEditActions(form,close,async()=>{const d=C.getData();if(value!==x.intensity){if(x.source==="note"){const n=d.notes.find(n=>n.id===x.noteId);if(!n||!changeNoteState(n,{name:s.name,stateId:s.id,intensity:value}))return false}
        else if(x.event){C.recordEvent("day_state_v1",{...x.event.payload,occurrenceId:x.id,selected:true,intensity:value,observation:true,action:"edit",observedAt:x.observedAt},false)}
        else{const check=d.checkins.find(c=>c.id===x.id);if(!check)return false;check.intensity=value;check.updatedAt=new Date(Math.max(Date.now(),(Date.parse(check.updatedAt)||0)+1)).toISOString()}}
        if(await saveHistoryChange(form)){refresh();return true}return false});
    });return frame.card
  }
  C.renderStateHistoryCard=renderStateHistoryCard;
  function noteActions(card,head,n){
    if(!n?.id)return;
    const {controls,pencil,trash}=historyActions(card.querySelector(".st34-note-header"),"заметку");
    const current=()=>C.getData().notes.find(x=>String(x.id)===String(n.id));
    const isPublished=x=>x&&(x.publicPublished||["pending","published"].includes(x.publicModerationStatus));
    function allowed(){const x=current();if(!x)return false;if(isPublished(x)){C.inlineStatus(card,"Сначала сними заметку с публикации в сообществе.","error");return false}return true}
    const persist=async()=>{const immediate=C.save();return immediate||(C.whenSaved?await C.whenSaved():true)};
    function notify(type){C.recordEvent(type,{noteId:n.id},false);window.dispatchEvent(new CustomEvent("setka:v34-sync-request"));}
    function refresh(){
      if(card.closest("#stNotesFeed"))refreshNotesFeed();
      else if(card.isConnected){const row=current();if(row){const replacement=renderNoteCard(card.parentElement,row,{compact:true});card.replaceWith(replacement)}else card.remove()}
    }
    pencil.onclick=()=>{
      if(!allowed()||card.querySelector(".st34-note-edit"))return;
      const original=current(),form=document.createElement("form");form.className="st34-note-edit";
      const ta=document.createElement("textarea");ta.className="st-textarea st34-note-edit-field";ta.setAttribute("aria-label","Текст заметки");ta.maxLength=5000;ta.required=true;ta.value=original.text||"";
      const row=document.createElement("div");row.className="st-row";
      const cancel=document.createElement("button"),save=document.createElement("button");cancel.type="button";cancel.className="st-secondary";cancel.textContent="Отмена";save.type="submit";save.className="st-primary";save.textContent="Сохранить";
      row.append(cancel,save);form.append(ta,row);head.hidden=true;controls.hidden=true;head.after(form);ta.focus({preventScroll:true});
      const contextTools=card.querySelector(".st-note-context-tools");card.setEditingContext?.(true);
      cancel.onclick=()=>{form.remove();head.hidden=false;controls.hidden=false;card.setEditingContext?.(false);refresh()};
      form.onsubmit=async e=>{e.preventDefault();if(save.disabled||!allowed())return;const text=ta.value.trim();if(!text){C.inlineStatus(form,"Напиши текст заметки.");return}
        save.disabled=cancel.disabled=true;const x=current();if(!x)return;
        // Preserve original date, session, pattern and exact replay snapshot.
        x.text=text;x.updatedAt=new Date(Math.max(Date.now(),(Date.parse(x.updatedAt)||0)+1)).toISOString();
        if(!await persist()){C.inlineStatus(form,"Не удалось сохранить изменения. Попробуй ещё раз.","error");save.disabled=cancel.disabled=false;return}
        notify("note_edit");form.remove();head.hidden=false;controls.hidden=false;card.setEditingContext?.(false);refresh();
      };
    };
    trash.onclick=async()=>{
      if(!allowed()||trash.disabled)return;trash.disabled=pencil.disabled=true;
      const confirmed=await C.noteDeleteConfirm(card,{title:"Удалить заметку?",body:"Запись исчезнет из личной истории. Это действие нельзя отменить.",accept:"Удалить"});
      if(!confirmed||!card.isConnected||!allowed()){trash.disabled=pencil.disabled=false;if(trash.isConnected)trash.focus({preventScroll:true});return}
      const d=C.getData(),deleted=C.mergeNoteDeletions(d.settings,{noteDeletionsV1:{[String(n.id)]:new Date().toISOString()}});
      d.settings={...(d.settings||{}),noteDeletionsV1:deleted};d.notes=C.filterDeletedNotes(d.notes,deleted);
      if(!await persist()){C.inlineStatus(card,"Удаление ещё не удалось сохранить на устройстве. Повтори попытку после восстановления хранилища.","error");const retry=document.createElement("button");retry.type="button";retry.className="st-secondary";retry.textContent="Повторить удаление";retry.onclick=async()=>{if(await persist()){notify("note_delete");refresh()}};card.appendChild(retry);return}
      notify("note_delete");refresh();
    };
  }

  function aiNoteBadge(author){const b=document.createElement("span");b.className="st-ai-origin-icon";b.textContent="ИИ";b.title="Добавлено с ИИ: "+String(author||"Личный ИИ");b.setAttribute("aria-label",b.title);return b}
  function renderNoteCard(parent,n,{compact=false}={}){
    const card=document.createElement("article");card.className="st34-note-card";card.dataset.noteId=String(n.id);
    card.classList.add("st-note-context");
    const mood=noteMood(n);
    function theme(value){const record=C.getData().notes.find(x=>String(x.id)===String(n.id))||n,dayRow=dayRows(C.getData()).get(observationDayOf(record)),context=observationPeriod(dayRow,record,"note",false),mood=value??context?.payload.value??null;applyObservationCardTheme(card,mood)}
    theme(mood);
    const header=document.createElement("div");header.className="st34-note-header";
    const date=document.createElement("time");date.className="st34-note-date";
    const observed=n.observedAt||n.createdAt;date.textContent=observed?dt(observed):"";
    if(observed&&Number.isFinite(Date.parse(observed)))date.dateTime=new Date(observed).toISOString();if(n.aiTimePrecisionV1==="date"&&n.observationDayV1){date.dateTime=n.observationDayV1;date.textContent=dayDate(n.observationDayV1).toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"})}
    header.appendChild(date);card.appendChild(header);if(n.aiOriginV1?.kind==="personal_ai")header.append(aiNoteBadge(n.aiOriginV1.author));const moodSlot=document.createElement("span");moodSlot.className="st-note-mood st-note-header-mood";header.insertBefore(moodSlot,date);
    const head=document.createElement("div");
    head.innerHTML=`<div class="st34-note-text">${esc(n.text)}</div>`;
    noteActions(card,head,n);
    card.appendChild(head);
    const row=()=>C.getData().notes.find(x=>String(x.id)===String(n.id))||n;
    const locked=x=>x.publicPublished||["pending","published"].includes(x.publicModerationStatus);
    const refreshMood=()=>{const record=row(),value=noteMood(record),context=observationPeriod(dayRows(C.getData()).get(observationDayOf(record)),record,"note",false),display=value??context?.payload.value??null;theme(display);moodSlot.hidden=display===null;contextMoodArt(moodSlot,display,true);moodSlot.setAttribute("aria-label","Настроение: "+(display===null?"не выбрано":DAY_MOOD_NAMES[display-1]));moodSlot.title=value==null&&display!=null?"Связанная отметка настроения":""};
    refreshMood();
    const picker=noteMoodPicker(card,()=>noteMood(row()),async value=>{
      const x=row();if(locked(x))return false;x.noteMoodV1=value;x.noteMoodAtV1=x.observationDayV1?x.observedAt:new Date().toISOString();x.noteMoodOffsetV1=x.observationDayV1?x.localOffsetMinutes:C.localOffset();x.updatedAt=new Date(Math.max(Date.now(),(Date.parse(x.updatedAt)||0)+1)).toISOString();C.save();
      if(C.whenSaved&&!await C.whenSaved()){C.inlineStatus(card,"Не удалось сохранить настроение.","error");return false}
      C.recordEvent("note_edit",{noteId:x.id,noteMood:value},false);window.dispatchEvent(new Event("setka:v34-sync-request"));refreshMood();card.updateNoteEditorMood?.();return true
    });
    // Saved mood is a display badge; context editing is available only via the pencil.
    const markArea=document.createElement("div");card.append(markArea);
    const redrawMarks=()=>{markArea.replaceChildren();renderNoteMarks(markArea,row())};
    redrawMarks();
    const tools=document.createElement("div");tools.className="st-note-context-tools";tools.hidden=true;card.append(tools);
    if(n.id&&!locked(row())){
      let stateControl=null;
      const moodAdd=document.createElement("button");moodAdd.type="button";moodAdd.className="st34-note-state-add st-context-mood-button";moodAdd.setAttribute("aria-label","Настроение");
      const updateMoodButton=()=>{const value=noteMood(row());contextMoodArt(moodAdd,value,true);moodAdd.setAttribute("aria-pressed",String(value!==null))};
      moodAdd.onclick=()=>{tools.append(picker.root);picker.toggle()};tools.append(moodAdd);
      const selectedStates=()=>explicitNoteStates(row());
      const stateMarks=document.createElement("div");stateMarks.className="st-context-selected-marks";
      function redrawEditor(){updateMoodButton();renderSelectedStateMarks(stateMarks,selectedStates(),x=>stateControl?.openState?.(x.name));stateControl?.refreshSelection?.()}
      const eventControl=mountLinkedEventPicker(tools,()=>row().linkedEventsV1||[],async items=>{const x=row();if(locked(x))return false;const previous=x.linkedEventsV1,updated=x.updatedAt;applyLinkedEvents(x,items);C.save();if(C.whenSaved&&!await C.whenSaved()){x.linkedEventsV1=previous;x.updatedAt=updated;C.save();return false}redrawMarks();window.dispatchEvent(new Event("setka:v34-sync-request"));return true});
      stateControl=C.noteStatePicker?.(tools,async choice=>{const x=row();if(locked(x)||!changeNoteState(x,choice))return false;C.save();if(C.whenSaved&&!await C.whenSaved())return false;redrawMarks();redrawEditor();window.dispatchEvent(new Event("setka:v34-sync-request"));return true},()=>selectedStates().map(x=>x.name),{allowUnrated:true,getSelected:selectedStates});
      tools.append(stateMarks);
      card.setEditingContext=open=>{tools.hidden=!open;markArea.hidden=open;closeContextPanels(tools);picker.root.hidden=true;if(open){redrawEditor();eventControl.update()}};
      card.updateNoteEditorMood=updateMoodButton;

    }
    appendNoteVisual(card,n);
    parent.appendChild(card);return card;
  }


  // Lucide 0.456.0 (17 paths); see docs/third-party/lucide-LICENSE.txt.
  const DAY_TAGS=[
    ["work","Работа","M12 12h.01 M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2 M22 13a18.15 18.15 0 0 1-20 0 M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"],
    ["study","Учёба","M12 7v14 M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"],
    ["walk","Прогулка","M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z M16 17h4 M4 13h4"],
    ["sport","Спорт","M14.4 14.4 9.6 9.6 M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z M21.5 21.5-1.4-1.4 M3.9 3.9 2.5 2.5 M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"],
    ["hobby","Хобби","M13.5 6.5h.01 M17.5 10.5h.01 M8.5 7.5h.01 M6.5 12.5h.01 M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"],
    ["social","Общение","M7.9 20A9 9 0 1 0 4 16.1L2 22Z M8 12h.01 M12 12h.01 M16 12h.01"],
    ["rest","Отдых","M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3 M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z M5 18v2 M19 18v2"],
    ["trip","Поездка","M21 8l-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8 M7 14h.01 M17 14h.01 M5 10h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2Z M5 18v2 M19 18v2"],
    ["sleep","Сон","M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"]
  ];

  const ENTITY_ICONS=Object.freeze([
    ["plus","Другое","M5 12h14 M12 5v14"],
    ...DAY_TAGS.map(([id,label,path])=>[id,label,path]),
    ["coffee","Кофе","M10 2v2 M14 2v2 M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1 M6 2v2"],
    ["tea","Чай","M6 8l1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8 M5 8h14 M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0 M12 8l1-6h2"],
    ["music","Музыка","M9 18V5l12-2v13 M3 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M15 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0"],
    ["headphones","Наушники","M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"],
    ["heart","Сердце","M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"],
    ["bag","Покупки","M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z M3 6h18 M16 10a4 4 0 0 1-8 0"],
    ["plane","Самолёт","M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"],
    ["bike","Велосипед","M15 17.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0z M2 17.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0z M14 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0z M12 17.5V14l-3-3 4-3 2 3h2"],
    ["sun","Солнце","M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z M12 2v2 M12 20v2 M4.93 4.93 1.41 1.41 M17.66 17.66 1.41 1.41 M2 12h2 M20 12h2 M6.34 17.66-1.41 1.41 M19.07 4.93-1.41 1.41"],
    ["tree","Природа","M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z M7 16v6 M13 19v3 M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"],
    ["flower","Цветок","M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1 M10 8a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z M12 10v12 M12 22c4.2 0 7-1.667 7-5-4.2 0-7 1.667-7 5Z M12 22c-4.2 0-7-1.667-7-5 4.2 0 7 1.667 7 5Z"],
    ["pet","Животные","M9 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z M16 8a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z M18 16a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"],
    ["food","Еда","M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2 M7 2v20 M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"],
    ["game","Игры","M6 11L10 11 M8 9L8 13 M15 12L15.01 12 M18 10L18.01 10 M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"],
    ["camera","Фото","M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z M9 13a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z"],
    ["brain","Мысли","M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4 M17.599 6.5a3 3 0 0 0 .399-1.375 M6.003 5.125A3 3 0 0 0 6.401 6.5 M3.477 10.896a4 4 0 0 1 .585-.396 M19.938 10.5a4 4 0 0 1 .585.396 M6 18a4 4 0 0 1-1.967-.516 M19.967 17.484A4 4 0 0 1 18 18"],
    ["laptop","Компьютер","M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"],
    ["home","Дом","M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8 M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"],
    ["bed","Кровать","M2 4v16 M2 8h18a2 2 0 0 1 2 2v10 M2 17h20 M6 8v9"],
    ["shower","Душ","M4 4 2.5 2.5 M13.5 6.5a4.95 4.95 0 0 0-7 7 M15 5 5 15 M14 17v.01 M10 16v.01 M13 13v.01 M16 10v.01 M11 20v.01 M17 14v.01 M20 11v.01"],
    ["bolt","Энергия","M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"],
    ["waves","Спокойствие","M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"],
    ["star","Вдохновение","M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"]
  ]);
  const iconEntry=id=>ENTITY_ICONS.find(x=>x[0]===id);
  function entityIconPath(id){return iconEntry(id)?.[2]||null}
  C.entityIconPath=entityIconPath;
  function eventCatalogRows(d){
    const rows=new Map(DAY_TAGS.map(([key,label,path])=>[key,{key,label,path,iconId:key,dashboardHidden:false,hidden:false}]));
    for(const e of (d.events||[]).filter(e=>e.type==="day_context_catalog_v1"&&e.payload?.key).sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt))){
      const p=e.payload;if(LEGACY_STATE_EVENT_KEYS.has(p.key))continue;
      const old=rows.get(p.key)||{key:p.key,label:p.label||"Событие",iconId:ENTITY_ICONS.find(x=>x[1].toLocaleLowerCase("ru-RU")===String(p.label||"").trim().toLocaleLowerCase("ru-RU"))?.[0]||"plus",dashboardHidden:false,hidden:false};
      const iconId=iconEntry(p.iconId)?.[0]||old.iconId;
      rows.set(p.key,{...old,label:typeof p.label==="string"&&p.label.trim()?p.label:old.label,iconId,path:entityIconPath(iconId),hidden:typeof p.hidden==="boolean"?p.hidden:old.hidden,dashboardHidden:typeof p.dashboardHidden==="boolean"?p.dashboardHidden:typeof p.hidden==="boolean"?p.hidden:old.dashboardHidden});
    }
    return [...rows.values()].filter(x=>!LEGACY_STATE_EVENT_KEYS.has(x.key))
  }
  // Legacy "hidden" hid a dashboard shortcut, not the canonical category.
  function linkedEventCatalog(d){return eventCatalogRows(d).map(x=>[x.key,x.label,x.path])}
  const eventDashboardHidden=row=>row.hidden===true||row.dashboardHidden===true;
  function findEventCategoryByName(rows,label){const key=String(label||"").trim().toLocaleLowerCase("ru-RU");return rows.find(x=>String(x.label||"").trim().toLocaleLowerCase("ru-RU")===key)}
  function eventCategoryCreateTarget(rows,label){const existing=findEventCategoryByName(rows,label);return existing&&eventDashboardHidden(existing)?existing:null}
  function eventDisplay(key,label){const row=eventCatalogRows(C.getData()).find(x=>x.key===key);return row||{key,label,path:entityIconPath("plus")}}
  C.eventDisplay=eventDisplay;
  C.getLinkedEventCatalog=()=>linkedEventCatalog(C.getData());
  C.getDefaultEventCatalog=()=>DAY_TAGS.map(x=>x.slice());
  function writeEventCategory(row,patch={}){
    const next={...row,...patch};const label=String(next.label||"").trim();
    if(!label||label.length>80||/^стресс$/i.test(label))throw Error("Стресс относится к состояниям. Проверь название события.");
    if(eventCatalogRows(C.getData()).some(x=>x.key!==next.key&&x.label.trim().toLocaleLowerCase("ru-RU")===label.toLocaleLowerCase("ru-RU")))throw Error("Такое событие уже есть.");
    const saved=C.recordEvent("day_context_catalog_v1",{key:next.key,label,iconId:iconEntry(next.iconId)?.[0]||"plus",dashboardHidden:next.dashboardHidden===true,hidden:next.hidden===true},false);
    if(!saved)throw Error("Не удалось сохранить категорию.");window.dispatchEvent(new Event("setka:v34-sync-request"));return saved
  }
  function iconPicker(parent,initial,onChange){
    let selected=iconEntry(initial)?.[0]||null;
    const input=document.createElement("input");input.className="st-input";input.placeholder="Поиск значка";input.setAttribute("aria-label","Поиск значка");parent.append(input);
    const grid=document.createElement("div");grid.className="st-entity-icon-grid";parent.append(grid);
    function render(){grid.replaceChildren();const q=input.value.toLocaleLowerCase("ru-RU").trim();for(const [id,label,path] of ENTITY_ICONS.filter(x=>!q||(x[0]+" "+x[1]).toLocaleLowerCase("ru-RU").includes(q))){
      const b=document.createElement("button");b.type="button";b.title=label;b.setAttribute("aria-label",label);b.setAttribute("aria-pressed",String(selected===id));b.innerHTML=dayIcon(path);b.onclick=()=>{selected=id;onChange(id);for(const option of grid.querySelectorAll("button"))option.setAttribute("aria-pressed",String(option===b))};grid.append(b)
    }}input.oninput=render;render();
  }
  C.mountEntityIconPicker=iconPicker;
  function paintEventTile(button,info,{selected=false,count=0,colors=[],accent=null}={}){
    button.classList.add("st-unified-event-tile");button.classList.toggle("chosen",selected);button.setAttribute("aria-pressed",String(selected));
    if(accent||colors.length)button.style.setProperty("--observation-accent",accent||colors.at(-1));else button.style.removeProperty("--observation-accent");
    button.innerHTML=dayStateOrbit(info.path||entityIconPath("plus"),count,colors,{glyphScale:.67})+"<span>"+esc(info.label)+"</span>";
    button.title=info.label+(count?" · отметок: "+count:"");button.setAttribute("aria-label",info.label+(count?", отметок: "+count:""));return button
  }
  function newEventTile(parent,info,opts={},onClick){parent.classList.add("st-unified-event-grid");const button=document.createElement("button");button.type="button";paintEventTile(button,info,opts);if(onClick)button.onclick=onClick;parent.append(button);return button}
  function openCategoryEditor(root,{title,label="",iconId:initialIcon=null,defaultPath=null,placeholder,onSave,onSaved}){
      if(root.querySelector(".st-event-category-dialog"))return;
      const dialog=document.createElement("dialog");dialog.className="st-event-category-dialog";dialog.setAttribute("aria-label",title);root.append(dialog);
      const form=document.createElement("form");form.className="st-event-category-form";dialog.append(form);
      const h=document.createElement("h4");h.textContent=title;h.tabIndex=-1;h.autofocus=true;form.append(h);
      let iconId=initialIcon;const nameRow=document.createElement("div");nameRow.className="st-event-category-name";form.append(nameRow);
      const preview=document.createElement("div");preview.className="st-event-icon-preview";preview.innerHTML=dayIcon(entityIconPath(iconId)||defaultPath||entityIconPath("plus"));nameRow.append(preview);
      const name=document.createElement("input");name.className="st-input";name.placeholder=placeholder;name.setAttribute("aria-label",placeholder);name.maxLength=80;name.required=true;name.value=label;nameRow.append(name);
      iconPicker(form,iconId,id=>{iconId=id;preview.innerHTML=dayIcon(entityIconPath(id))});
      const status=document.createElement("div");status.className="st-event-category-status";status.setAttribute("role","status");form.append(status);
      const actions=document.createElement("div");actions.className="st-event-category-actions";const cancel=document.createElement("button");cancel.type="button";cancel.className="st-secondary";cancel.textContent="Отмена";cancel.onclick=()=>dialog.close();const save=document.createElement("button");save.type="submit";save.className="st-primary";save.textContent="Сохранить";actions.append(cancel,save);form.append(actions);
      const viewport=window.visualViewport;function fit(){if(!viewport)return;dialog.style.height=Math.min(390,Math.max(150,viewport.height-24))+"px";dialog.style.top=viewport.offsetTop+"px";dialog.style.bottom="auto";dialog.style.marginTop=Math.max(0,(viewport.height-dialog.offsetHeight)/2)+"px"}
      function cleanup(){viewport?.removeEventListener("resize",fit);viewport?.removeEventListener("scroll",fit);observer.disconnect();dialog.remove()}
      const observer=new MutationObserver(()=>{if(!dialog.isConnected){viewport?.removeEventListener("resize",fit);viewport?.removeEventListener("scroll",fit);observer.disconnect()}});observer.observe(document.getElementById("st34Layer"),{childList:true,subtree:true});
      dialog.addEventListener("close",cleanup,{once:true});dialog.showModal();h.focus({preventScroll:true});fit();viewport?.addEventListener("resize",fit);viewport?.addEventListener("scroll",fit);
      form.onsubmit=e=>{e.preventDefault();try{
        const result=onSave({label:name.value.trim(),iconId});dialog.close();onSaved?.(result);
      }catch(e){status.textContent=e.message||"Не удалось сохранить."}};
  }
  C.openCategoryEditor=openCategoryEditor;
  function eventCatalogManager(parent,onChanged){
    const root=document.createElement("div");root.className="st-event-catalog-manager";parent.append(root);
    function draw(){
      root.replaceChildren();const rows=eventCatalogRows(C.getData());
      function group(title,items){const h=document.createElement("h4");h.textContent=title;root.append(h);const grid=document.createElement("div");grid.className="st-unified-event-grid st-event-management-grid";root.append(grid);
        for(const row of items){const tile=document.createElement("div");tile.className="st-event-management-tile";grid.append(tile);
          const edit=document.createElement("button");edit.type="button";edit.className="st-event-tile-main";paintEventTile(edit,row);edit.setAttribute("aria-label","Изменить событие: "+row.label);edit.onclick=()=>openEditor(row);tile.append(edit);
          const visibility=document.createElement("button");visibility.type="button";visibility.className="st-event-tile-visibility";visibility.innerHTML=dashboardActionBadge(eventDashboardHidden(row)?"plus":"close");visibility.setAttribute("aria-label",(eventDashboardHidden(row)?"Добавить на дашборд: ":"Скрыть с дашборда: ")+row.label);
          visibility.onclick=()=>{try{writeEventCategory(row,{hidden:false,dashboardHidden:!eventDashboardHidden(row)});draw();onChanged?.()}catch(e){C.inlineStatus(root,e.message,"error")}};tile.append(visibility)
        }if(!items.length){const p=document.createElement("small");p.textContent="Пока пусто";grid.append(p)}
      }
      group("На дашборде «Сегодня»",rows.filter(x=>!eventDashboardHidden(x)));group("Другие мои события",rows.filter(eventDashboardHidden));
      const create=document.createElement("button");create.type="button";create.className="st-secondary";dashboardActionLabel(create,"Создать событие");create.onclick=()=>openEditor(null);root.append(create);
    }
    function openEditor(row){
      openCategoryEditor(root,{title:row?"Изменить событие":"Новое событие",label:row?.label||"",iconId:row?.iconId||"plus",placeholder:"Название события",onSave:({label,iconId})=>{
        const rows=eventCatalogRows(C.getData()),restore=!row&&eventCategoryCreateTarget(rows,label);
        if(restore)writeEventCategory(restore,{hidden:false,dashboardHidden:false});
        else {const current=row?rows.find(x=>x.key===row.key)||row:null;writeEventCategory(current||{key:C.id("daytag"),hidden:false},{label,iconId,hidden:false,dashboardHidden:current?eventDashboardHidden(current):false})}
        return !!restore;
      },onSaved:restore=>{draw();onChanged?.();if(restore)C.inlineStatus(root,"Существующее событие возвращено на дашборд.")}});
    }
    draw();return {root,draw};
  }
  function mountLinkedEventPicker(parent,get,onChoose){
    const root=document.createElement("div");root.className="st34-note-state-picker st-linked-event-picker";
    const toggle=document.createElement("button");toggle.type="button";toggle.className="st34-note-state-add st-event-add-toggle";toggle.innerHTML=dayIcon(contextIconPaths.event);
    const marks=document.createElement("div");marks.className="st-context-selected-marks st-event-selected-marks";
    const panel=document.createElement("div");panel.className="st34-note-state-panel st-unified-event-grid";panel.hidden=true;
    let busy=false;
    function setOpen(open){if(open)closeContextPanels(parent,panel);panel.hidden=!open;root.classList.toggle("open",open);if(open)draw();toggle.setAttribute("aria-expanded",String(open))}
    async function choose(x){if(busy)return;busy=true;try{const old=get(),next=old.some(y=>y.key===x.key)?old.filter(y=>y.key!==x.key):[...old,{key:x.key,label:x.label}];if(await onChoose(next)!==false){setOpen(false);update()}}finally{busy=false}}
    const update=()=>{const items=get();toggle.classList.toggle("has-linked-state",items.length>0);toggle.setAttribute("aria-label","События"+(items.length?": "+items.length:""));toggle.setAttribute("aria-expanded",String(!panel.hidden));marks.replaceChildren();
      for(const x of items){const info=eventDisplay(x.key,x.label),mark=document.createElement("button");mark.type="button";mark.className="st-context-selected-mark st-selected-event-mark";mark.innerHTML=dayIcon(info.path);mark.title=info.label;mark.setAttribute("aria-label",info.label+" — изменить выбор");mark.onclick=()=>setOpen(panel.hidden);marks.append(mark)}
      if(!panel.hidden)draw()
    };
    function draw(){panel.replaceChildren();const choices=new Map(linkedEventCatalog(C.getData()).map(([key,label,path])=>[key,{key,label,path}]));for(const x of get())if(!choices.has(x.key))choices.set(x.key,eventDisplay(x.key,x.label));
      for(const x of choices.values())newEventTile(panel,x,{selected:get().some(y=>y.key===x.key)},()=>choose(x))
    }
    toggle.onclick=()=>setOpen(panel.hidden);root.append(toggle,panel);parent.append(root,marks);update();return {root,update};
  }
  function applyLinkedEvents(row,items){
    const previous=new Map((row.linkedEventsV1||[]).map(x=>[x.key,x]));
    row.linkedEventsV1=items.map(x=>previous.get(x.key)||{key:x.key,label:x.label,observedAt:row.observedAt,localOffsetMinutes:row.localOffsetMinutes});
    row.updatedAt=new Date(Math.max(Date.now(),(Date.parse(row.updatedAt)||0)+1)).toISOString();
  }
  C.mountLinkedEventPicker=mountLinkedEventPicker;C.applyLinkedEvents=applyLinkedEvents;
  function closeContextPanels(parent,except){
    for(const panel of parent.querySelectorAll(".st-note-mood-picker,.st34-note-state-panel,.st-context-note-panel"))if(panel!==except){panel.hidden=true;const wrap=panel.closest(".st34-note-state-picker");wrap?.classList.remove("open");wrap?.querySelector("button")?.setAttribute("aria-expanded","false")}
  }
  C.closeContextPanels=closeContextPanels;
  function contextMoodArt(el,value,live=false){
    el.replaceChildren();const v=value??3;const canvas=window.SETKA_MOOD_SQUISH?.staticFace?.(v);
    el.dataset.value=String(v);el.classList.toggle("st-context-mood-empty",value==null);
    if(canvas){canvas.className="st-day-squish-face";el.append(canvas)}else el.innerHTML=dayIcon("M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M8 10h.1 M16 10h.1 M8 15q4 3 8 0");
    el.style.setProperty("--context-mood-color",value==null?"#888":dayMoodColor(v));
    el.classList.toggle("st-context-mood-selected",value!=null);
    if(live&&value!=null&&canvas)window.SETKA_MOOD_SQUISH?.registerLiveFace?.(canvas,v);
  }
  C.contextMoodArt=contextMoodArt;
  C.mountLinkedMoodPicker=(parent,get,onChoose)=>{
    const button=document.createElement("button");button.type="button";button.className="st34-note-state-add st-context-mood-button";button.dataset.moodId=C.id("contextmood");
    const update=()=>{const m=get();contextMoodArt(button,m,true);button.setAttribute("aria-label","Настроение"+(m==null?"":": "+DAY_MOOD_NAMES[m-1]));const card=parent.closest(".st-ai-pending,.st-event-input-card,.st-note-editor,.st-states-quick .st-day-state-card");if(card){card.classList.toggle("st-context-has-mood",m!=null);card.style.setProperty("--context-accent",m==null?"#555":dayMoodColor(m));card.style.setProperty("--context-selection-accent",dayMoodColor(m))}};
    parent.append(button);const picker=noteMoodPicker(parent,get,async v=>{const ok=await onChoose(v);if(ok!==false)update();return ok});button.onclick=()=>picker.toggle();update();return {button,root:picker.root,update};
  };
  // Preserve historic raw tags; never fabricate a state measurement from them.
  const LEGACY_STATE_EVENT_KEYS=new Set(["stress"]);
  function historicalDayStates(definitions,stateMap){
    const byId=new Map((definitions||[]).map(x=>[x.id,x]));
    return [...stateMap].filter(([,x])=>x.selected===true).map(([id,x])=>({id,name:byId.get(id)?.name||x.label||"Состояние"}));
  }
  let dayClockTimer=0,daySelected=null,dayMonth=null,dayFull=false,dayStatePicker=false,dayTagPicker=false,dayStateEdit=null,dayMoodDraft=null,journalFilter='all',journalLimit=30;
  let dayMoodFocus=null,dayPeriodView=null,dayScopePrompt=null,dayEditDate=null,dayLaunchKind=null;
  const dayEditTimes=new Map();
  const dayScopeModes=new Map();
  const scopeOf=x=>window.SetkaObservationsV1.observationScope(x);
  const scopeKey=()=>scopedDayKey("day-scope:"+daySelected);
  function rememberedEveningScope(key){try{const value=localStorage.getItem(key+":evening");return value==="day"||value==="moment"?value:null}catch(_){return null}}
  const selectedDayScope=()=>dayScopeModes.get(scopeKey())||(daySelected<dayKey(new Date())?"day":rememberedEveningScope(scopeKey())||"moment");
  const dayKey=v=>{const d=new Date(v);return Number.isFinite(+d)?d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"):""};
  const localDay=(v,offset)=>{const t=Date.parse(v);return Number.isFinite(t)&&Number.isFinite(offset)?new Date(t+offset*60000).toISOString().slice(0,10):dayKey(v)};
  const dayDate=k=>new Date(k+"T12:00:00");
  const observationDayOf=x=>window.SetkaObservationsV1.observationDay(x)||localDay(x.observedAt,x.localOffsetMinutes);
  function dayObservationFields(day,scope,clock,now=new Date()){
    const recordedAtV1=now.toISOString(),historical=day<dayKey(now);
    if(!historical||scope==="day")return {observedAt:recordedAtV1,recordedAtV1,observationDayV1:day,timeScopeV1:scope,localOffsetMinutes:-now.getTimezoneOffset()};
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock||""))return null;
    const t=new Date(day+"T"+clock+":00");if(!Number.isFinite(+t)||dayKey(t)!==day||t.getHours()*60+t.getMinutes()!==Number(clock.slice(0,2))*60+Number(clock.slice(3)))return null;
    return {observedAt:t.toISOString(),recordedAtV1,observationDayV1:day,timeScopeV1:scope,localOffsetMinutes:-t.getTimezoneOffset()}
  }
  function selectedObservationFields(){return dayObservationFields(daySelected,selectedDayScope(),dayEditTimes.get(scopeKey()))}
  function offsetDay(k,days){const date=dayDate(k);date.setDate(date.getDate()+days);return dayKey(date)}
  function dayDistance(from,to){const a=dayDate(from),b=dayDate(to);return Math.round((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/86400000)}
  function shiftDay(k,amount,monthly=false){const date=dayDate(k);if(monthly){const n=date.getDate();date.setDate(1);date.setMonth(date.getMonth()+amount);date.setDate(Math.min(n,new Date(date.getFullYear(),date.getMonth()+1,0).getDate()))}else date.setDate(date.getDate()+amount*7);return dayKey(date)}
  const contextIconPaths=Object.freeze({state:"m12 3 8 9-8 9-8-9Z",event:"M8 3H3v5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"});
  C.contextIconPath=kind=>contextIconPaths[kind];
  const dayIcon=(path,cls="")=>'<svg class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const dashboardActionPaths=Object.freeze({plus:"M12 5v14 M5 12h14",minus:"M5 12h14",close:"M6 6l12 12 M18 6L6 18"});
  function dashboardActionIcon(kind){return dayIcon(dashboardActionPaths[kind],"st-dashboard-action-svg")}
  function dashboardActionBadge(kind){return '<span class="st-dashboard-action-badge">'+dashboardActionIcon(kind)+'</span>'}
  function dashboardActionLabel(button,label){button.classList.add("st-dashboard-action-label");button.innerHTML=dashboardActionIcon("plus");button.append(document.createTextNode(label));return button}
  C.dashboardActionIcon=dashboardActionIcon;C.dashboardActionLabel=dashboardActionLabel;
  function renderStateDashboardManager(root,{states,presets,onRestore,onEdit,onCreate,onDone}){
    root.classList.add("st-day-inline","st-state-dashboard-manager");root.replaceChildren();
    const title=document.createElement("b");title.textContent="Добавить на дашборд";root.append(title);
    const choices=document.createElement("div");choices.className="st-day-quick";root.append(choices);
    const add=(label,fn)=>{const btn=document.createElement("button");btn.type="button";btn.className="st-day-chip";dashboardActionLabel(btn,label);btn.onclick=fn;choices.append(btn)};
    const byName=name=>states.find(x=>x.name.toLocaleLowerCase("ru-RU")===name.toLocaleLowerCase("ru-RU"));
    const create=name=>{const existing=byName(name);if(existing){if(existing.dashboardHiddenV1)onRestore(existing);return}onCreate(name)};
    for(const st of states.filter(x=>x.dashboardHiddenV1)){
      const tile=document.createElement("div");tile.className="st-day-chip st-state-restore-tile";
      const edit=document.createElement("button");edit.type="button";edit.className="st-state-restore-name";edit.textContent=st.name;edit.setAttribute("aria-label","Изменить состояние: "+st.name);edit.onclick=()=>onEdit(st);
      const plus=document.createElement("button");plus.type="button";plus.className="st-state-restore-plus";plus.innerHTML=dashboardActionBadge("plus");plus.setAttribute("aria-label","Добавить на дашборд: "+st.name);plus.onclick=()=>onRestore(st);tile.append(edit,plus);choices.append(tile);
    }
    for(const name of presets)if(!byName(name))add(name,()=>create(name));
    const form=document.createElement("form");form.className="st-day-custom";const input=document.createElement("input");input.maxLength=80;input.required=true;input.placeholder="Своё состояние";input.setAttribute("aria-label",input.placeholder);const submit=document.createElement("button");submit.type="submit";submit.textContent="Добавить";form.append(input,submit);form.onsubmit=e=>{e.preventDefault();const name=input.value.trim();if(name)create(name)};root.append(form);
    const done=document.createElement("button");done.type="button";done.className="st-day-chip st-day-dashboard-done";done.textContent="Готово";done.onclick=onDone;root.append(done);
  }
  C.renderStateDashboardManager=renderStateDashboardManager;
  // A dot is one observation. No circle outline; after six, distribute
  // the actual number evenly and reduce dot size to keep separation.
  function stateOrbitGeometry(count){
    const n=Math.max(0,Math.floor(Number(count)||0)),radius=10.3;
    const spacing=n<=6?Math.PI/3:2*Math.PI/n;
    const dotRadius=Math.min(1.05,2*radius*Math.sin(spacing/2)*.33);
    return Array.from({length:n},(_,i)=>({x:12+radius*Math.sin(i*spacing),y:12-radius*Math.cos(i*spacing),r:dotRadius}));
  }
  function dayStateOrbit(path,count=0,colors=[],{glyphScale=.55}={}){
    const dots=stateOrbitGeometry(count).map((p,i)=>'<circle cx="'+p.x.toFixed(3)+'" cy="'+p.y.toFixed(3)+'" r="'+p.r.toFixed(3)+'" fill="'+(colors[i]||"currentColor")+'" stroke="none"/>').join("");
    return '<svg class="st-day-state-orbit" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="translate('+((24-24*glyphScale)/2).toFixed(2)+' '+((24-24*glyphScale)/2).toFixed(2)+') scale('+glyphScale+')"><path d="'+path+'"/></g>'+dots+'</svg>';
  }
  // A purely visual preference, scoped to the active user on this browser.
  const DAY_FOOTPRINT_STYLES=Object.freeze([
    {id:"sun",name:"Солнечный диск",paths:["M70 0 H79","M38 -3 Q46 0 38 3","M11 -1 H22 V1 H11Z"]},
    {id:"crystal",name:"Кристалл",paths:["M70 0 L75 -5 L80 0 L75 5Z","M36 0 L42 -4 L48 0 L42 4Z","M11 0 L18 -3 L23 0 L18 3Z"]},
    {id:"mechanism",name:"Орбитальный механизм",paths:["M73 -5 L73 5 L79 5 L79 -5Z","M39 -3 H45 V3 H39Z","M13 -1 V1 H22 V-1Z"]},
    {id:"lotus",name:"Лотос",paths:["M69 -6 Q81 -6 81 0 Q81 6 69 6 Q75 0 69 -6Z","M33 -3 Q46 -5 48 0 Q46 5 33 3Z","M11 0 Q20 -6 24 0 Q20 6 11 0Z"]},
    {id:"galaxy",name:"Галактика",paths:["M70 -7 Q74 0 79 7","M35 -5 Q41 0 47 5","M11 -2 Q18 -5 23 3"]},
    {id:"mandala",name:"Мандала",paths:["M70 -5 L75 -2 L79 -5 L78 0 L79 5 L75 2 L70 5Z","M37 -3 Q42 -6 47 -3 L43 0 L47 3 Q42 6 37 3Z","M11 0 L17 -3 L22 0 L17 3Z"]}
  ]);
  const DAY_FOOTPRINT_DEFAULT="lotus";
  const DAY_FRAME_COLORS=Object.freeze([{id:"silver",label:"Серебро",color:"#d6e2ed"},{id:"white",label:"Белый",color:"#ffffff"},{id:"ice",label:"Ледяной голубой",color:"#8dc8ff"},{id:"steel",label:"Стальной",color:"#929eaf"}]);
  const scopedDayKey=base=>window.SetkaDataScopeV1?.key?.(base)||base;
  const daySettingsKey=()=>scopedDayKey("setka:day-squish-settings:v2");
  const validDaySettings=p=>p&&DAY_FOOTPRINT_STYLES.some(x=>x.id===p.style)&&Number.isFinite(p.level)&&p.level>=0&&p.level<=100&&DAY_FRAME_COLORS.some(x=>x.color===p.frame)&&(p.frameLevel===undefined||Number.isFinite(p.frameLevel)&&p.frameLevel>=0&&p.frameLevel<=100)&&Number.isFinite(p.updatedAt);
  const defaultDaySettings=()=>({style:DAY_FOOTPRINT_DEFAULT,level:50,frame:DAY_FRAME_COLORS[0].color,frameLevel:50,updatedAt:0});
  function localDaySettings(){
    try{const data=JSON.parse(localStorage.getItem(daySettingsKey())||"null");if(validDaySettings(data))return {...data,frameLevel:data.frameLevel??50};
      const p=defaultDaySettings(),style=localStorage.getItem(scopedDayKey("setka:day-footprint-style:v1")),level=localStorage.getItem(scopedDayKey("setka:day-footprint-color:v1")),frame=localStorage.getItem(scopedDayKey("setka:day-frame-color:v1"));
      if(DAY_FOOTPRINT_STYLES.some(x=>x.id===style))p.style=style;
      if(level!==null&&Number.isFinite(Number(level)))p.level=Math.max(0,Math.min(100,Number(level)));
      if(DAY_FRAME_COLORS.some(x=>x.color===frame))p.frame=frame;return p;
    }catch(_){return defaultDaySettings()}
  }
  let daySettings=localDaySettings(),dayPrefsDb=null;
  function openDayPrefs(){
    if(dayPrefsDb)return dayPrefsDb;
    dayPrefsDb=new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(Error("storage_unavailable"));return}
      const request=indexedDB.open("setka-day-squish-settings-v2",1);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains("settings"))request.result.createObjectStore("settings")};
      request.onerror=()=>reject(request.error||Error("storage_unavailable"));request.onblocked=()=>reject(Error("storage_blocked"));
      request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();dayPrefsDb=null};resolve(db)};
    });dayPrefsDb.catch(()=>{dayPrefsDb=null});return dayPrefsDb;
  }
  async function dayPrefsTransaction(mode,value,key=daySettingsKey()){
    const db=await openDayPrefs();return new Promise((resolve,reject)=>{
      const tx=db.transaction("settings",mode),store=tx.objectStore("settings"),r=mode==="readwrite"?store.put(value,key):store.get(key);let result;
      r.onsuccess=()=>{result=mode==="readwrite"?value:r.result};tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(tx.error||Error("storage_failed"));
    });
  }
  // Apply immediately, persist the local cache synchronously, and coalesce
  // rapid slider changes into ordered IndexedDB transactions. No older
  // write may overwrite a newer selection.
  const dayPrefsPending=new Map();let dayPrefsWriting=false;
  async function flushDayPrefs(){
    if(dayPrefsWriting)return;dayPrefsWriting=true;
    try{while(dayPrefsPending.size){
      const [key,job]=dayPrefsPending.entries().next().value;dayPrefsPending.delete(key);
      let durable=false;try{await dayPrefsTransaction("readwrite",job.p,key);durable=true}catch(_){}
      const ok=job.local||durable;for(const done of job.waiters)done(ok);
    }}finally{dayPrefsWriting=false;if(dayPrefsPending.size)void flushDayPrefs()}
  }
  function saveDaySettings(style,level,frame,frameLevel){
    const p={style,level,frame,frameLevel,updatedAt:Math.max(Date.now(),daySettings.updatedAt+1)};
    if(!validDaySettings(p))return Promise.resolve(false);
    daySettings=p;const key=daySettingsKey();let local=false;
    try{const raw=JSON.stringify(p);localStorage.setItem(key,raw);local=localStorage.getItem(key)===raw}catch(_){}
    const promise=new Promise(resolve=>{const prior=dayPrefsPending.get(key);dayPrefsPending.set(key,{p,local,waiters:[...(prior?.waiters||[]),resolve]})});
    void flushDayPrefs();return promise
  }
  async function restoreDaySettings(){
    try{const p=await dayPrefsTransaction("readonly");if(validDaySettings(p)&&p.updatedAt>daySettings.updatedAt){daySettings={...p,frameLevel:p.frameLevel??50};const layer=document.getElementById("st34Layer");if(layer&&!layer.classList.contains("hidden")&&layer.querySelector(".st-title")?.textContent?.trim()==="Сегодня"&&!document.getElementById("st34InfoOverlay"))dayRefresh()}}catch(_){}
  }
  function readDayFootprintStyle(){return daySettings.style}
  function readDayColor(){return daySettings.level}
  function readDayFrameColor(){return daySettings.frame}
  function readDayFrameLevel(){return daySettings.frameLevel??50}
  function displayDayFrameColor(color=readDayFrameColor(),level=readDayFrameLevel(),globalLevel=readDayColor()){const frame=window.SetkaObservationsV1.dayFrameDisplayColor(color,level);return displayDayColor(frame,globalLevel)}
  const displayDayColor=(hex,level=readDayColor())=>window.SetkaObservationsV1.dayDisplayColor(hex,level);
  let dayFootprintSvgSerial=0;
  // Six categories, independently of minutes of play. One central and five peripheral positions.
  function dayFootprint(row,completed=false){
    const mood=dayMoodScore(row,completed),events=dayEventObservations(row);
    const flags=[mood!==null,[...activeDayStates(row).values()].some(x=>x.selected),events.length>0,Boolean(row?.notes?.length),Boolean(row?.pulse),(row?.sessions||[]).some(s=>!isFreeExploration(s))];
    const ms=Math.max(0,Number(row?.ms)||0),minutes=Math.floor(ms/60000);
    const states=dayStateObservations(row);
    const moods=visibleDayMoods(row),summary=moods.findLast(e=>scopeOf(e)==="day");
    const uniformMood=summary&&!moods.some(e=>scopeOf(e)==="moment"&&e.projection!=="session")?summary.payload.value:null;
    const timeline=window.SetkaObservationsV1.dayTimeline(row,moods,states);
    if(uniformMood!==null)timeline.uniformMood=uniformMood;
    const orbitColors=[],blocks=[...(row?.ex||[]).map(x=>({at:x.startedAt,offset:x.localOffsetMinutes,ms:Number(x.durationMs)||0,sessionId:x.sessionId})),...(row?.fallbackSessions||((row?.sessions||[]).filter(s=>!(row?.ex||[]).some(e=>e.sessionId===s.id)))).map(s=>({at:s.startedAt,offset:s.localOffsetMinutes,ms:recordedSessionPlayMs(s),sessionId:s.id}))].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
    let cumulative=0;for(const block of blocks){const start=cumulative;cumulative+=block.ms;const minute=window.SetkaObservationsV1.minuteOfDay(block.at,block.offset);const points=timeline.moods.filter(p=>block.sessionId&&p.sessionId===block.sessionId);
      for(let i=Math.floor(start/60000);i<Math.min(120,Math.floor(cumulative/60000));i++){const t=minute===null?null:minute+Math.max(0,(i*60000-start)/60000);orbitColors[i]=uniformMood!==null?rawDayMoodColor(uniformMood):t===null?DAY_NEUTRAL:window.SetkaObservationsV1.moodColorAt(points,t,DAY_MOOD_COLORS,DAY_NEUTRAL)}
    }
    return {mood:uniformMood??mood,flags,minutes,played:ms>0,active:ms>0||flags.some(Boolean),timeline,orbitColors};
  }
  function dayElapsed(k,now=new Date()){const today=dayKey(now);return k<today?1440:k>today?0:now.getHours()*60+now.getMinutes()+now.getSeconds()/60}
  function dayClockArt(mark,elapsed,level=readDayColor()){
    const end=Math.max(0,Math.min(1440,Number(elapsed)||0)),r=106,xy=(radius,m)=>[(radius*Math.sin(m*Math.PI/720)).toFixed(4),(-radius*Math.cos(m*Math.PI/720)).toFixed(4)],polar=(radius,m)=>xy(radius,m).join(" ");
    let svg='<circle r="'+r+'" stroke="#444449" stroke-width="5" fill="none"/>';
    const serial=++dayFootprintSvgSerial,segments=window.SetkaObservationsV1.dayClockSegments(mark.timeline,end,mark.active,DAY_MOOD_COLORS);
    // Adjacent sub-arcs share exact endpoint colors. Tiny overlaps prevent antialias gaps.
    segments.forEach((seg,i)=>{
      const c=displayDayColor(seg.color,level),d=displayDayColor(seg.colorEnd,level);
      if(seg.end-seg.start>=1440){svg+='<circle r="'+r+'" stroke="'+c+'" stroke-width="5" fill="none"/>';return}
      let stroke=c;
      if(c!==d){const id="st-day-gradient-"+serial+"-"+i,[x1,y1]=xy(r,seg.start),[x2,y2]=xy(r,seg.end);svg+='<defs><linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"><stop offset="0" stop-color="'+c+'"/><stop offset="1" stop-color="'+d+'"/></linearGradient></defs>';stroke='url(#'+id+')'}
      const start=i===0?seg.start:Math.max(0,seg.start-.16),stop=i===segments.length-1?seg.end:Math.min(end,seg.end+.16);
      svg+='<path d="M'+polar(r,start)+' A'+r+' '+r+' 0 '+(stop-start>720?1:0)+' 1 '+polar(r,stop)+'" stroke="'+stroke+'" stroke-width="5" fill="none"/>';
    });
    for(const {hour,value,minute} of mark.timeline?.hours||[])if(mark.active&&end>0&&(Number.isFinite(minute)?minute:hour*60)<=end)svg+='<circle class="st-day-mark-lit" cx="'+(94*Math.sin(hour*Math.PI/12)).toFixed(2)+'" cy="'+(-94*Math.cos(hour*Math.PI/12)).toFixed(2)+'" r="4.5" fill="'+displayDayColor(mark.timeline?.uniformMood!=null?rawDayMoodColor(mark.timeline.uniformMood):value===null?"#ffffff":rawDayMoodColor(value),level)+'"/>';
    return svg;
  }
  function dayFootprintSvg(mark,styleId=readDayFootprintStyle(),elapsed=1440,level=readDayColor(),fixedHours=false,bodyOnly=false){
    const filled=Math.min(6,mark.flags.filter(Boolean).length),total=Math.max(0,Math.floor(Number(mark.minutes)||0)),n=Math.min(120,total);
    if(!filled&&!n&&!mark.timeline)return "";
    const style=DAY_FOOTPRINT_STYLES.find(x=>x.id===styleId)||DAY_FOOTPRINT_STYLES.find(x=>x.id===DAY_FOOTPRINT_DEFAULT);
    let svg='<svg viewBox="0 0 220 220" fill="none" aria-hidden="true" style="color:'+displayDayColor(rawDayMoodColor(mark.mood),level)+'"><g transform="translate(110 110)">';
    const group=(period,direction,attrs="")=>'<g class="st-footprint-layer" style="--footprint-period:'+period+'s;--footprint-direction:'+direction+'" '+attrs+'>';
    svg+=group(32,"normal");
    // An ellipse is invariant under 180 degrees: 180/30 = 6 degrees per minute.
    for(let i=0;i<Math.min(n,30);i++)svg+='<ellipse rx="'+(24+2.5*Math.sin(i*.073)).toFixed(2)+'" ry="'+(65+3*Math.sin(i*.037)).toFixed(2)+'" transform="rotate('+(i*6-20)+')" stroke="'+(mark.orbitColors?.[i]?displayDayColor(mark.orbitColors[i],level):"currentColor")+'" stroke-width="1.15" opacity="'+(n>30?.46:.85)+'"/>';
    svg+='</g>';
    // Outer ornaments first, central petals second, middle ornaments third.
    const stages=[{path:style.paths[0],start:30,period:43,dir:"reverse",width:1.6,opacity:.95,scale:.96},{path:style.paths[2],start:60,period:23,dir:"reverse",width:1.3,opacity:1,central:true},{path:style.paths[1],start:90,period:54,dir:"normal",width:1.1,opacity:.64}];
    for(const stage of stages){
      const count=Math.min(30,Math.max(0,n-stage.start));if(!count)continue;
      svg+=group(stage.period,stage.dir,'stroke="currentColor" stroke-width="'+stage.width+'" opacity="'+stage.opacity+'" stroke-linejoin="round" stroke-linecap="round"');
      const path=(i,attrs="")=>'<path d="'+stage.path+'" transform="rotate('+(i*12-90)+')'+(stage.scale?' scale('+stage.scale+')':'')+'" '+attrs+'/>';
      // Close the cyclic weave: the final petals pass beneath the first.
      // The mask only cuts the final three petals, so the first petal is not painted twice.
      let mask=null;
      if(stage.central&&count===30){
        mask="st-footprint-seam-"+(++dayFootprintSvgSerial);
        svg+='<defs><mask id="'+mask+'" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="-32" y="-32" width="64" height="64" style="mask-type:luminance"><rect x="-32" y="-32" width="64" height="64" fill="white" stroke="none"/>'+path(0,'fill="black" stroke="black" stroke-width="1.5"')+path(1,'fill="black" stroke="black" stroke-width="1.5"')+'</mask></defs>';
      }
      for(let i=0;i<count;i++){
        const attrs=(stage.central?'fill="var(--footprint-bg,#191919)"':'fill="none"')+(mark.orbitColors?.[stage.start+i]?' stroke="'+displayDayColor(mark.orbitColors[stage.start+i],level)+'"':'');
        svg+=path(i,attrs+(mask&&i>=27?' mask="url(#'+mask+')"':''));
      }
      svg+='</g>';
    }
    // Independent stationary calendar frame. Older saved snapshots keep their original layout.
    if(mark.timeline){
      if(!bodyOnly)svg+='<g class="st-day-clock-frame" data-elapsed="'+elapsed+'">'+dayClockArt(mark,elapsed,level)+'</g>';
      if(filled&&!n)svg+='<circle r="3" fill="'+(mark.timeline.uniformMood!=null?displayDayColor(rawDayMoodColor(mark.timeline.uniformMood),level):DAY_NEUTRAL)+'"/>';
    }else if(filled){
      svg+=group(58,"reverse");
      for(let i=0;i<5;i++){const lit=i<filled-1;svg+='<circle class="'+(lit?'st-day-mark-lit':'st-day-mark-idle')+'" cx="'+(86*Math.sin(i*Math.PI*2/5)).toFixed(2)+'" cy="'+(-86*Math.cos(i*Math.PI*2/5)).toFixed(2)+'" r="4.5" fill="'+(lit?'currentColor':'#353535')+'"/>'}
      svg+='</g><circle class="st-day-mark-lit" r="5" fill="currentColor"/>';
    }
    return svg+'</g></svg>';
  }
  function isFreeExploration(s){return !!(s.isExploration||s.sessionType==="exploration"||s.requestKey==="explore")}
  function recordedSessionPlayMs(s){
    const positive=v=>Math.max(0,Number(v)||0);
    const usage=Array.isArray(s.usage)?s.usage.reduce((a,x)=>a+positive(x.durationMs),0):0;
    const measured=positive(s.measuredActiveMs)+positive(s.afterFeedbackActiveMs);
    return Math.max(usage,measured,isFreeExploration(s)?positive(s.explorationActiveMs):0);
  }
  function dayRows(d){
    const map=new Map(),at=k=>{if(!map.has(k))map.set(k,{ex:[],sessions:[],notes:[],checks:[],marks:[],pulseGroups:new Map()});return map.get(k)};
    const covered=new Set();
    for(const x of d.patternExposures||[]){if(!(Number(x.durationMs)>0)||!x.startedAt)continue;const k=localDay(x.startedAt,x.localOffsetMinutes);if(!k)continue;at(k).ex.push(x);if(x.sessionId)covered.add(x.sessionId)}
    for(const s of d.sessions||[]){const k=localDay(s.startedAt,s.localOffsetMinutes);if(k)at(k).sessions.push(s)}
    for(const n of d.notes||[]){const k=observationDayOf(n);if(k)at(k).notes.push(n)}
    for(const m of C.moodObservations(d)){const k=observationDayOf(m);if(k)at(k).marks.push({id:m.id,type:"day_mood_v1",wallAt:m.recordedAtV1||m.observedAt,projection:m.source==="day"?undefined:m.source,sessionId:m.sessionId||null,payload:{observedAt:m.observedAt,timeScopeV1:scopeOf(m),day:k,value:m.value,selected:true,confirmed:m.source==="day"?m.confirmed===true:true,source:m.source,sourceId:m.sourceId,phase:m.phase,localOffsetMinutes:m.localOffsetMinutes,sessionId:m.sessionId||null}})}
    for(const c of C.stateObservations(d,{includeDayEvents:false})){const k=observationDayOf(c);if(k)at(k).checks.push(c)}
    for(const e of d.events||[]){
      if(e.type==="sensor_connected"&&e.payload?.sourceType==="ble_heart_rate"){const k=localDay(e.wallAt,e.payload?.localOffsetMinutes);if(k){const r=at(k);r.pulse=true;(r.pulseTimes??=[]).push({at:e.wallAt,offset:e.payload?.localOffsetMinutes})}}
      if(e.type==="day_mood_v1"||e.type==="day_context_v1"&&e.payload?.occurrenceId)continue;
      if(!["day_mood_v1","day_context_v1","day_state_v1"].includes(e.type)||!/^\d{4}-\d{2}-\d{2}$/.test(e.payload?.day||""))continue;at(e.payload.day).marks.push(e)
    }
    for(const e of window.SetkaObservationsV1.linkedEventObservations(d)){const k=observationDayOf(e);if(k)(at(k).linkedEvents??=[]).push(e)}
    const sessionOffsets=new Map((d.sessions||[]).map(s=>[s.id,s.localOffsetMinutes]));
    for(const sample of C.pulse?.realHeartRates?.(d.physio?.samples)||[]){
      const k=localDay(sample.observedAt,sample.localOffsetMinutes??sample.payload?.localOffsetMinutes??sessionOffsets.get(sample.sessionId));
      if(k){const r=at(k);r.pulse=true;const id=sample.payload?.connectionId||sample.sessionId||sample.sourceId||sample.id;let g=r.pulseGroups.get(id);if(!g){g={id,samples:[]};r.pulseGroups.set(id,g)}g.samples.push(sample)}
    }
    const allFree=window.SetkaObservationsV1.freePlayPeriods(d.patternExposures||[]);
    for(const g of allFree){
      // Keep a single period even if it crosses midnight, but allocate its
      // exposure duration to the corresponding calendar day.
      const byDay=new Map();for(const x of g.exposures){const k=localDay(x.startedAt,x.localOffsetMinutes);if(!k)continue;if(!byDay.has(k))byDay.set(k,[]);byDay.get(k).push(x)}
      const startDay=localDay(g.startedAt,g.localOffsetMinutes);
      for(const [k,exposures] of byDay){const first=exposures[0];(at(k).freePeriods??=[]).push({...g,day:k,startsHere:k===startDay,dayStartedAt:first.startedAt,dayOffset:first.localOffsetMinutes,dayDurationMs:exposures.reduce((sum,x)=>sum+Number(x.durationMs),0)})}
    }
    for(const r of map.values()){
      r.marks.sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt));
      r.freePeriods??=[];r.fallbackSessions=r.sessions.filter(s=>!covered.has(s.id));
      const grouped=new Map();
      for(const x of r.ex){if(!x.sessionId)continue;const id=String(x.sessionId);let g=grouped.get(id);if(!g){g={id,sessionId:x.sessionId,startedAt:x.startedAt,localOffsetMinutes:x.localOffsetMinutes,durationMs:0,exposures:[]};grouped.set(id,g)}if(Date.parse(x.startedAt)<Date.parse(g.startedAt)){g.startedAt=x.startedAt;g.localOffsetMinutes=x.localOffsetMinutes}g.durationMs+=Number(x.durationMs);g.exposures.push(x)}
      r.playPeriods=[...grouped.values(),...r.fallbackSessions.map(s=>({id:s.id,sessionId:s.id,startedAt:s.startedAt,localOffsetMinutes:s.localOffsetMinutes,durationMs:recordedSessionPlayMs(s),exposures:[]})),...r.freePeriods.filter(g=>g.startsHere)].filter(g=>g.durationMs>0);
      r.ms=r.ex.reduce((n,x)=>n+Number(x.durationMs),0)+r.fallbackSessions.reduce((n,s)=>n+recordedSessionPlayMs(s),0);r.played=r.ms>0
    }
    return map
  }
  // ALMA cycle palette: red, green and purple reused verbatim.
  // Mood values remain the existing research scale, 1 (low) through 5 (high).
  const DAY_MOOD_COLORS=Object.freeze({1:"#ff435f",2:"#ff9655",3:"#f4d45d",4:"#4fd39a",5:"#c45cff"});
  const DAY_NEUTRAL="#eeeeee";
  const DAY_MOOD_NAMES=Object.freeze(["Очень плохо","Плохо","Нейтрально","Хорошо","Отлично"]);
  function lastDayMood(row){const moods=visibleDayMoods(row),last=moods.findLast(e=>scopeOf(e)==="moment")||moods.at(-1);return last?.payload.value??null}
  function showDayEventTile({key,hidden,count,canWrite}){if(LEGACY_STATE_EVENT_KEYS.has(key))return false;return count>0||(canWrite&&!hidden)}
  function dayEventObservations(row){return [...window.SetkaObservationsV1.legacyDayEventObservations(row?.marks),...(row?.linkedEvents||[])].sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt))}
  function dayStateObservations(row){return window.SetkaObservationsV1.stateObservations({checkins:row?.checks||[],events:row?.marks||[]})}
  function activeDayStates(row,observations=dayStateObservations(row)){const map=new Map();for(const x of observations){const prev=map.get(x.symptomId);map.set(x.symptomId,{selected:true,count:(prev?.count||0)+1,intensity:x.intensity??null,at:x.observedAt,label:x.label,event:x.event,legacy:x.event?null:x})}return map}
  function visibleDayMoods(row){const moods=[];for(const e of row?.marks||[]){if(e.type!=="day_mood_v1")continue;if(e.payload.selected===false){if(e.payload.replacesEventId){const i=moods.findIndex(x=>x.id===e.payload.replacesEventId);if(i>=0)moods.splice(i,1)}else {const i=moods.findLastIndex(x=>!x.projection);if(i>=0)moods.splice(i,1)}}else if([1,2,3,4,5].includes(e.payload.value))moods.push(e)}const summary=moods.findLast(e=>scopeOf(e)==="day");return moods.filter(e=>scopeOf(e)!=="day"||e===summary).map(e=>({...e,recordedAtV1:e.wallAt,wallAt:e.payload.observedAt||e.wallAt})).sort((a,b)=>Date.parse(a.wallAt)-Date.parse(b.wallAt))}
  function dayMoodScore(row,completed=false){const moods=visibleDayMoods(row),summary=moods.findLast(e=>scopeOf(e)==="day");return completed?(summary?.payload.value??window.SetkaObservationsV1.dayMoodSummary(moods.filter(e=>scopeOf(e)==="moment").map(e=>e.payload.value))):lastDayMood(row)}
  function observationPeriod(row,x,kind,todayGrouping=true){
    if(!row||!x)return null;
    const note=kind==="note"?x:row.notes?.find(n=>String(n.id)===String(x.noteId|| (x.source==="note"?x.sourceId:""))||(kind==="state"&&(n.stateCheckinIds||[]).includes(x.id))||(kind==="event"&&x.source==="state"&&(n.stateCheckinIds||[]).includes(x.sourceId)));
    const state=kind==="state"?x:kind==="event"&&x.source==="state"?row.checks?.find(c=>c.id===x.sourceId):null;
    const ids=new Set([...(note?.stateCheckinIds||[]),...(state?[state.id]:[]),...(x.stateCheckinIds||[])]);
    const primary=(row.linkedEvents||[]).filter(e=>e.source==="event"&&(kind==="event"&&e.id===x.id||note&&e.noteId===note.id||(e.stateCheckinIds||[]).some(id=>ids.has(id))));
    const explicit=[];
    if(kind==="event"&&x.source==="event"&&[1,2,3,4,5].includes(x.mood))explicit.push("event-mood:"+x.id);
    if(note&&[1,2,3,4,5].includes(note.noteMoodV1))explicit.push("note-mood:"+note.id);
    if(state&&[1,2,3,4,5].includes(state.linkedMoodV1))explicit.push("state-mood:"+state.id);
    for(const e of primary)if([1,2,3,4,5].includes(e.mood))explicit.push("event-mood:"+e.id);
    for(const c of row.checks||[])if(ids.has(c.id)&&[1,2,3,4,5].includes(c.linkedMoodV1))explicit.push("state-mood:"+c.id);
    const inToday=kind==="note"?x.noteOriginV1==="day":kind==="state"?x.source==="day"||!!x.event:kind==="event"&&(x.quick===true||x.source==="day");
    return window.SetkaObservationsV1.simultaneousMoodFor(visibleDayMoods(row),x.observedAt||x.wallAt||x.at,scopeOf(x),explicit,todayGrouping&&inToday)
  }
  function observationColor(row,x,kind){return dayMoodColor(observationPeriod(row,x,kind)?.payload.value??null)}
  function periodMatches(row,x,kind,id){return !id||String(observationPeriod(row,x,kind)?.id)===String(id)}
  function resolveDayPeriod(moods,day,editing,selection){
    const fallback=null;
    if(selection?.day!==day)return fallback;
    if(selection.id===null)return null;
    return moods.some(e=>String(e.id)===selection.id)?selection.id:fallback
  }
  function periodDots(count,color){return '<svg class="st-day-mood-observation-dots" viewBox="0 0 70 70" aria-hidden="true">'+stateOrbitGeometry(count).map(p=>'<circle cx="'+(35+(p.x-12)*3.78).toFixed(3)+'" cy="'+(35+(p.y-12)*3.78).toFixed(3)+'" r="'+Math.min(1.65,p.r*1.55).toFixed(3)+'" fill="'+color+'"/>').join("")+'</svg>'}
  function hasManualDayObservations(row){
    // Session surveys and sensor activity are not dashboard diary entries.
    return visibleDayMoods(row).some(e=>e.projection!=="session")||
      dayStateObservations(row).some(x=>!["pre","post"].includes(x.phase))||
      dayEventObservations(row).length>0||Boolean(row?.notes?.length)
  }
  function askDayScope(row,root){
    if(daySelected<dayKey(new Date())){if(dayEditDate!==daySelected)return Promise.resolve(null);if(!selectedObservationFields()){const input=root?.querySelector(".st-day-history-time");input?.reportValidity();input?.focus();return Promise.resolve(null)}return Promise.resolve(selectedDayScope())}
    const key=scopeKey(),remembered=dayScopeModes.get(key)||rememberedEveningScope(key);
    if(remembered)return Promise.resolve(remembered);
    if(new Date().getHours()<18||hasManualDayObservations(row))return Promise.resolve("moment");
    if(dayScopePrompt)return dayScopePrompt.promise;
    const overlay=document.createElement("div");overlay.className="st-day-scope-modal";
    const panel=document.createElement("section");panel.className="st-day-scope-dialog";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");panel.setAttribute("aria-labelledby","stDayScopeTitle");
    panel.innerHTML='<h3 id="stDayScopeTitle">К какому времени относится твоя отметка?</h3><p>Выбери, как хочешь вести наблюдения этим вечером.</p><button type="button" data-scope="moment"><b>К текущему моменту</b><small>Отмечаю то, что происходит сейчас</small></button><button type="button" data-scope="day"><b>За весь день</b><small>Подвожу итоги дня</small></button>';
    overlay.append(panel);const layer=document.getElementById("st34Layer"),oldInert=layer?.inert||false,previous=document.activeElement;
    let resolve;const promise=new Promise(r=>resolve=r);let closed=false;
    function close(value){if(closed)return;closed=true;if(value){dayScopeModes.set(key,value);try{localStorage.setItem(key+":evening",value)}catch(_){}}
      overlay.remove();document.removeEventListener("keydown",keydown,true);if(layer)layer.inert=oldInert;dayScopePrompt=null;
      if(previous?.isConnected&&previous.tagName!=="TEXTAREA"&&previous.tagName!=="INPUT")previous.focus?.({preventScroll:true});resolve(value)
    }
    function keydown(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close(null)}else if(e.key==="Tab"){e.preventDefault();const buttons=[...panel.querySelectorAll("button")],n=buttons.indexOf(document.activeElement);buttons[(n+(e.shiftKey?buttons.length-1:1))%buttons.length].focus()}}
    dayScopePrompt={promise,resolve:close};
    for(const btn of panel.querySelectorAll("button"))btn.onclick=()=>close(btn.dataset.scope);
    overlay.onclick=e=>{if(e.target===overlay)close(null)};
    if(layer)layer.inert=true;document.body.append(overlay);document.addEventListener("keydown",keydown,true);panel.querySelector("button").focus({preventScroll:true});
    return promise
  }
  function rawDayMoodColor(value){return window.SetkaObservationsV1.orderedMoodColor(value,DAY_MOOD_COLORS,DAY_NEUTRAL)}
  function dayMoodColor(value,level=readDayColor()){return displayDayColor(rawDayMoodColor(value),level)}
  function applyDayMoodTheme(el,value){el.style.setProperty("--day-accent",dayMoodColor(value));el.classList.toggle("has-day-mood",Number.isFinite(value)&&value>=1&&value<=5)}
  function moodJournalGroups(moods){
    const groups=[],byMinute=new Map();
    for(const e of moods){
      const t=Date.parse(e.wallAt),legacy=!e.projection&&e.payload?.confirmed!==true;
      if(!legacy||!Number.isFinite(t)){groups.push([e]);continue}
      const key=Math.floor(t/60000);
      if(!byMinute.has(key)){const g=[];byMinute.set(key,g);groups.push(g)}
      byMinute.get(key).push(e)
    }
    return groups
  }
  function journalItems(d,r){
    const items=[];
    const moods=visibleDayMoods(r);
    for(const group of moodJournalGroups(moods)){
      const last=group.at(-1);items.push({kind:"mood",at:last.wallAt,title:"Настроение "+face(last.payload.value),sub:last.projection==="session"?(last.payload.phase==="pre"?"До сессии":"После сессии"):last.projection==="note"?"К заметке":last.projection==="state"?"К состоянию":last.projection==="event"?"К событию":group.length>1?group.length+" прежних отметок за минуту":"Твоя отметка",group:group.length>1?group:null,deleteSpec:["session","state","event"].includes(last.projection)?null:{kind:"mood",ids:group.filter(e=>!["state","session","event"].includes(e.projection)).map(e=>e.id)}})
    }
    for(const e of dayEventObservations(r))items.push({kind:"event",at:e.observedAt,title:e.label,sub:e.quick?"Событие дня":e.source==="note"?"К заметке":e.source==="state"?"К состоянию":"Событие",fn:e.quick?undefined:e.source==="note"?()=>showNotes():e.source==="state"?()=>C.showSymptoms():()=>showEvents(),deleteSpec:e.quick?{kind:"event",key:e.key,label:e.label,eventId:e.id}:null});
    for(const x of r.sessions)items.push({kind:"session",at:x.startedAt,title:isFreeExploration(x)?"Свободная игра со сквишами":intentLabel(x.requestKey),sub:isFreeExploration(x)?fmt(recordedSessionPlayMs(x)):fmt(sessionDuration(x))+" · "+face(x.preState)+" → "+face(x.postState),fn:()=>showSessionDetail(x.id)});
    for(const x of window.SetkaObservationsV1.visiblePlayPeriods(r.freePeriods).filter(g=>g.startsHere))items.push({kind:"session",at:x.startedAt,title:"Свободная игра со сквишами",sub:fmt(x.durationMs),fn:()=>showFreePlayDetail(x,()=>showDayJournal(false))});
    for(const g of r.pulseGroups?.values()||[]){const ss=g.samples.slice().sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt)),first=ss[0],last=ss.at(-1);if(!first||!last)continue;items.push({kind:"pulse",at:last.observedAt,title:"Биосквиш · "+Math.round(first.value)+(ss.length>1?" → "+Math.round(last.value):"")+" BPM",sub:fmt(Math.max(0,Date.parse(last.observedAt)-Date.parse(first.observedAt))),fn:()=>{showPulse();if(first.payload?.connectionId||first.sessionId)C.pulse?.openMoment?.({type:"physio_connection",id:first.payload?.connectionId||first.sessionId,observedAt:last.observedAt})}})}
    for(const x of r.notes)items.push({kind:"note",at:x.observedAt,title:x.noteType==="voice"?"Голосовая заметка":"Заметка",sub:"Личная заметка",noteText:String(x.text||""),deleteSpec:{kind:"note",id:x.id}});
    for(const x of dayStateObservations(r)){
      const label=(d.symptoms||[]).find(y=>y.id===x.symptomId)?.name||x.label||"Состояние";
      items.push({kind:"state",at:x.observedAt,title:label+(Number.isInteger(x.intensity)?" · "+x.intensity+"/10":""),sub:x.phase==="pre"?"До сессии":x.phase==="post"?"После сессии":x.source==="note"?"К заметке":x.intensity===null?"Отмечено без оценки":"Твоё наблюдение",fn:()=>C.showSymptoms(),deleteSpec:x.event?{kind:"state",id:x.symptomId,eventId:x.id,label}:x.phase==="standalone"?{kind:"state",id:x.symptomId,checkId:x.id,label}:null});
    }
    for(const item of items){const spec=item.deleteSpec;let x=null;if(item.kind==="mood"){x=moods.find(e=>e.wallAt===item.at);item.color=dayMoodColor(x?.payload.value)}else if(item.kind==="note")x=r.notes.find(n=>n.id===spec?.id);else if(item.kind==="state")x=dayStateObservations(r).find(e=>e.id===(spec?.eventId||spec?.checkId))||dayStateObservations(r).find(e=>e.observedAt===item.at);else if(item.kind==="event")x=dayEventObservations(r).find(e=>e.id===spec?.eventId)||dayEventObservations(r).find(e=>e.observedAt===item.at&&e.label===item.title);if(x){item.cycleRecord=x;const origin=x.aiOriginV1||x.payload?.aiOriginV1||x.event?.payload?.aiOriginV1;if(origin?.kind==="personal_ai"){item.aiAuthor=origin.author;item.aiDateOnly=origin.timePrecision==="date"}item.timeScopeV1=scopeOf(x);item.periodId=String(item.kind==="mood"?x.id:observationPeriod(r,x,item.kind)?.id??"");if(item.kind!=="mood")item.color=observationColor(r,x,item.kind)}}
    return items.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))
  }
  const journalArt={mood:"M8 14q4 4 8 0 M9 9h.1 M15 9h.1 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",state:"M3 12h4l3-6 4 12 3-6h4",event:contextIconPaths.event,session:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M10 8l6 4-6 4z",note:"M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",pulse:"M3 12h4l3-6 4 12 3-6h4"};
  // Manual corrections use the same append-only events and note tombstones as existing screens.
  async function deleteJournalItem(spec,root,day){
    if(!spec||day!==daySelected||(day<dayKey(new Date())&&dayEditDate!==day))return false;
    const d=C.getData(),r=dayRows(d).get(day);if(!r)return false;
    if(spec.kind==="mood"){
      const valid=new Map(visibleDayMoods(r).map(e=>[e.id,e]));
      for(const id of spec.ids||[]){const e=valid.get(id);if(!e||e.projection==="session")continue;if(e.projection==="note"){const n=d.notes.find(n=>n.id===e.payload.sourceId);if(n){if(n.publicPublished||["pending","published"].includes(n.publicModerationStatus)){C.inlineStatus(root,"Сначала сними заметку с публикации в сообществе.","error");return false}n.noteMoodV1=null;n.updatedAt=new Date(Math.max(Date.now(),(Date.parse(n.updatedAt)||0)+1)).toISOString();C.save()}}else dayRecord("day_mood_v1",{value:null,confirmed:true,selected:false,replacesEventId:id})}
    }else if(spec.kind==="event"){
      const target=dayEventObservations(r).find(e=>e.quick&&e.key===spec.key&&e.id===spec.eventId);
      if(!target)return false;
      dayRecord("day_context_v1",{key:target.key,label:target.label,selected:false,replacesEventId:target.id,...(target.source==="event"?{occurrenceId:target.id,quick:true}:{})});
    }else if(spec.kind==="state"){
      const target=dayStateObservations(r).find(x=>x.symptomId===spec.id&&(spec.eventId?x.event&&x.id===spec.eventId:!x.event&&x.id===spec.checkId&&x.phase==="standalone"));
      if(!target)return false;
      dayRecord("day_state_v1",{symptomId:spec.id,label:spec.label,selected:false,intensity:null,action:"remove",observation:true,replacesEventId:spec.eventId||null,replacesCheckId:spec.checkId||null});
      dayStateEdit=null;
    }else if(spec.kind==="note"){
      const note=r.notes.find(x=>x.id===spec.id);if(!note)return false;if(note.publicPublished||["pending","published"].includes(note.publicModerationStatus)){C.inlineStatus(root,"Сначала сними заметку с публикации в сообществе.","error");return false}
      const deleted=C.mergeNoteDeletions(d.settings,{noteDeletionsV1:{[String(spec.id)]:new Date().toISOString()}});
      d.settings={...(d.settings||{}),noteDeletionsV1:deleted};d.notes=C.filterDeletedNotes(d.notes,deleted);C.save();
    }else return false;
    dayMoodDraft=null;
    const saved=C.whenSaved?await C.whenSaved():true;
    if(!saved){C.inlineStatus(root,"Не удалось подтвердить сохранение изменения на устройстве.","error");return false}
    if(spec.kind==="note")C.recordEvent("note_delete",{noteId:spec.id},false);
    window.dispatchEvent(new Event("setka:v34-sync-request"));return true
  }
  function renderJournalRow(parent,x,onDelete){
    const row=document.createElement(x.fn?"button":"div");row.className="st-day-entry st-journal-entry";row.style.setProperty("--observation-accent",x.color||"#aaa");
    row.innerHTML='<time>'+esc(x.timeScopeV1==="day"?(x.aiDateOnly?"Без времени":"За день"):new Date(x.at).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}))+'</time><span class="st-journal-icon">'+dayIcon(journalArt[x.kind]||journalArt.note)+'</span><div><b>'+esc(x.title)+'</b><span>'+esc(x.sub)+'</span></div>';
    if(x.cycleRecord)renderContextMarks(row.lastElementChild,{cycleRecord:x.cycleRecord});
    if(x.aiAuthor)row.lastElementChild.append(aiNoteBadge(x.aiAuthor));if(x.fn){row.type="button";row.onclick=x.fn}
    if(x.kind==="note"&&x.noteText){
      const body=row.lastElementChild;body.querySelector("span")?.remove();const content=document.createElement("p");content.className="st-journal-note-text";content.style.margin="3px 0 0";content.textContent=x.noteText;body.append(content);
      const toggle=document.createElement("button");toggle.type="button";toggle.className="st-journal-note-expand";toggle.setAttribute("aria-expanded","false");toggle.textContent="Развернуть";body.append(toggle);
      toggle.onclick=()=>{const expanded=content.classList.toggle("expanded");toggle.textContent=expanded?"Свернуть":"Развернуть";toggle.setAttribute("aria-expanded",String(expanded))};
      requestAnimationFrame(()=>{if(content.isConnected)toggle.hidden=content.scrollHeight<=content.clientHeight+1});
    }
    if(x.group){const details=document.createElement("details");details.className="st-journal-legacy";const summary=document.createElement("summary");summary.textContent="Все исходные отметки";details.append(summary);for(const e of x.group.slice().reverse()){const p=document.createElement("p");p.textContent=new Date(e.wallAt).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit",second:"2-digit"})+" · "+face(e.payload.value);details.append(p)}row.lastElementChild.append(details)}
    if(!x.deleteSpec||!onDelete){parent.append(row);return}
    const wrap=document.createElement("div");wrap.className="st-journal-wrap";wrap.append(row);
    const trash=document.createElement("button");trash.type="button";trash.className="st-journal-delete";trash.setAttribute("aria-label","Удалить запись: "+x.title);trash.innerHTML=dayIcon("M4 6h16 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7");wrap.append(trash);parent.append(wrap);
    trash.onclick=async()=>{if(trash.disabled)return;trash.disabled=true;try{await onDelete(x,wrap)}finally{if(trash.isConnected)trash.disabled=false}};
  }
  function showDayJournal(reset=true){
    if(reset===true){journalFilter="all";journalLimit=30}
    C.setNav("today");const d=C.getData();if(!daySelected)daySelected=dayKey(new Date());const r=dayRows(d).get(daySelected)||{ex:[],sessions:[],notes:[],checks:[],marks:[]};
    const b=C.screen("Журнал дня",dayDate(daySelected).toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long",year:"numeric"}),"МОЙ ДЕНЬ",()=>showToday());b.classList.add("st-day-page","st-journal-page");applyDayMoodTheme(b,dayMoodScore(r,daySelected<dayKey(new Date())));
    const controls=document.createElement("div");controls.className="st-day-quick";b.append(controls);
    const box=daySection(b,"История дня");const list=document.createElement("div");box.append(list);
    const all=journalItems(d,r),journalDay=daySelected;
    const onDelete=async(x,row)=>{if(!await C.inlineConfirm(row,{title:"Удалить запись?",body:x.deleteSpec.kind==="note"?"Заметка исчезнет из личной истории.":"Отметка будет снята, а отпечаток дня пересчитается.",accept:"Удалить"}))return;if(!row.isConnected||daySelected!==journalDay)return;const wrap=b.parentElement,scroll=wrap?.scrollTop||0;if(await deleteJournalItem(x.deleteSpec,row,journalDay)){showDayJournal(false);if(wrap)wrap.scrollTop=scroll}};
    function draw(){list.replaceChildren();for(const btn of controls.children){btn.classList.toggle("chosen",btn.dataset.kind===journalFilter);btn.setAttribute("aria-pressed",String(btn.dataset.kind===journalFilter))}
      const rows=all.filter(x=>journalFilter==="all"||x.kind===journalFilter);
      box.querySelector("h3").textContent="История дня · "+rows.length;
      for(const x of rows.slice(0,journalLimit))renderJournalRow(list,x,journalDay===dayKey(new Date())||dayEditDate===journalDay?onDelete:null);
      if(!rows.length){const p=document.createElement("p");p.className="st-day-small";p.textContent="Здесь пока нет записей.";list.append(p)}
      if(rows.length>journalLimit){const more=document.createElement("button");more.type="button";more.className="st-day-chip st-journal-more";more.textContent="Показать ещё · "+(rows.length-journalLimit);more.onclick=()=>{journalLimit+=30;const anchor=list.children[journalLimit-30];more.remove();for(const x of rows.slice(journalLimit-30,journalLimit))renderJournalRow(list,x,onDelete);if(rows.length>journalLimit)list.append(more);more.textContent="Показать ещё · "+(rows.length-journalLimit)};list.append(more)}
    }
    for(const [kind,title] of [["all","Всё"],["mood","Настроение"],["state","Состояния"],["event","События"],["session","Сессии"],["pulse","Пульс"],["note","Заметки"]]){const btn=document.createElement("button");btn.type="button";btn.className="st-day-chip";btn.dataset.kind=kind;btn.textContent=title;btn.onclick=()=>{journalFilter=kind;journalLimit=30;draw()};controls.append(btn)}
    draw()
  }
  const quickMarkTimes=new Map();
  function dayRecord(type,payload){
    const historical=daySelected<dayKey(new Date()),removing=payload.selected===false;
    const fields=removing?{timeScopeV1:payload.timeScopeV1||"moment",localOffsetMinutes:C.localOffset()}:selectedObservationFields();if(!fields)return null;
    if(payload.selected===true&&(type==="day_context_v1"||type==="day_state_v1")){
      const key=daySelected+"|"+type+"|"+(payload.key||payload.symptomId)+"|"+(payload.intensity??"none"),now=Date.now(),previous=quickMarkTimes.get(key);
      if(previous!=null&&now-previous<500)return null;
      quickMarkTimes.set(key,now);for(const [k,t] of quickMarkTimes)if(now-t>2000)quickMarkTimes.delete(k)
    }
    const scoped=type==="day_mood_v1"&&!historical&&fields.timeScopeV1==="moment";
    const recorded=C.recordEvent(type,{...payload,...fields,day:daySelected,...(type==="day_mood_v1"?{sessionId:scoped?C.getActiveSession()?.id||null:null}:{})},scoped);window.dispatchEvent(new Event("setka:v34-sync-request"));return recorded}
  let dayZoom=null;
  // Day planet: read-only projection. Only display preferences are persisted.
  const planetImages={"7": "data:image/webp;base64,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", "8": "data:image/webp;base64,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", "9": "data:image/webp;base64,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", "5": "data:image/webp;base64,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", "2": "data:image/webp;base64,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", "3": "data:image/webp;base64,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", "1": "data:image/webp;base64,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"};
  const planetThemes=[[7,'Оникс','Золотые символы'],[8,'Жемчуг','Предметы и стекло'],[9,'Нефрит','Сады и павильоны'],[5,'Луна','Орбитальные станции'],[2,'Пустыня','Путешествия и стихии'],[3,'Кристальная','Минералы и механизмы'],[1,'Лесная','Лесные миниатюры']];
  const planetKey=()=>scopedDayKey('setka:day-planet:v1');
  let planetMount=null,planetLoad=null,planetPending=null,planetTemp=new Map(),planetSurface=null;
  function planetPrefs(){
    const key=planetKey();let p=planetTemp.get(key);
    if(!p)try{p=JSON.parse(localStorage.getItem(key))}catch{}
    return {active:p?.active===true,world:planetThemes.some(t=>t[0]===p?.world)?p.world:7,girl:p?.girl!==false,traveller:Number.isFinite(p?.traveller)?Math.min(1.6,Math.max(.6,p.traveller)):1,radius:Number.isFinite(p?.radius)?Math.min(1.12,Math.max(.65,p.radius)):1,marks:Number.isFinite(p?.marks)?Math.min(1.65,Math.max(.45,p.marks)):1}
  }
  function planetRows(d,r){
    const rows=[],O=window.SetkaObservationsV1;
    if(!r)return rows;
    function put(kind,x,title,text,detail,value,at=x.observedAt||x.at||x.startedAt){
      const offset=x.localOffsetMinutes??x.event?.payload?.localOffsetMinutes??x.legacy?.localOffsetMinutes;
      const m=O.minuteOfDay(at,offset),all=scopeOf(x)==='day'||m==null;
      rows.push({kind,title,text,detail,value,all,minute:all?0:Math.floor(m)})
    }
    for(const e of dayEventObservations(r)){
      const label=DAY_TAGS.find(t=>t[0]===e.key)?.[1]||e.label||'Событие';
      put('event',e,e.label||label,label,'Событие')
    }
    for(const x of dayStateObservations(r)){
      const name=d.symptoms?.find(y=>y.id===x.symptomId)?.name||x.label||'Состояние';
      put('state',x,name,name,Number.isInteger(x.intensity)?'Интенсивность · '+x.intensity+'/10':'Состояние',x.intensity)
    }
    for(const n of r.notes||[])put('note',n,n.noteType==='voice'?'Голосовая заметка':'Заметка','Заметка',String(n.text||''),noteMood(n));
    for(const e of visibleDayMoods(r)){const v=e.payload.value;put('mood',e.payload,DAY_MOOD_NAMES[v-1],'Настроение','Настроение',v,e.payload.observedAt||e.wallAt)}
    for(const x of r.playPeriods||[])if(x.durationMs>0)put('squish',x,'Со сквишами','Сквиш',fmt(x.durationMs),x.durationMs/60000);
    for(const g of r.pulseGroups?.values()||[]){
      const ss=g.samples.filter(s=>Number.isFinite(s.value)&&s.value>0).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));
      const x=ss.at(-1);if(!x)continue;
      put('bio',x,'Пульс','Пульс',Math.round(x.value)+' уд/мин',x.value);
      rows.at(-1).samples=ss.filter((_,i)=>i%Math.ceil(ss.length/96)===0).map(s=>s.value)
    }
    if(typeof dayFootprint==='function'&&rows.some(r=>r.kind==='mood')){
      const {moods,uniformMood}=dayFootprint(r).timeline;
      rows.dialTimeline={moods:moods.map(({minute,value})=>({minute,value})),uniformMood}
    }
    return rows
  }
  const planetCSS=document.createElement('style');
  planetCSS.textContent=`
  .st-day-orbit.p117{position:relative;isolation:isolate}
  .p117>canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block}
  .p117-options,.p117-more{min-width:0;max-width:100%;box-sizing:border-box}
  .p117-options h3{margin:14px 0 8px}
  .p117-options label{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;font-size:14px;margin:16px 0}
  .p117-options output{color:#b9c8d4;font-variant-numeric:tabular-nums}
  .p117-options input{grid-column:1/-1;width:100%;min-width:0;margin:0;accent-color:#e1e5f5}
  .p117-options .p119-preview{display:block;width:132px;height:132px;margin:12px auto 0}
  .p117-options .p119-preview[hidden]{display:none}
  .p117-enabled{overflow-x:hidden;grid-template-columns:minmax(0,1fr);touch-action:pan-y}
  .p117-switch{display:flex;gap:6px}
  .p117-options{margin:0 0 18px;color:#eee}
  .p117-options button,.p117-pop button{font:500 13px -apple-system,BlinkMacSystemFont,Arial,sans-serif;border:1px solid #ffffff24;color:#ededf3;background:#222226;cursor:pointer;min-height:38px;border-radius:14px;padding:6px 9px}
  .p117-switch button{flex:1}
  .p117-options button[aria-pressed=true]{background:#e9ebf1;color:#17171b;border-color:white}
  .p117-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-width:100%}
  .p117-list button{min-width:0;width:100%;padding:7px 0;font-size:clamp(10px,2.95vw,13px)}
  .p117-list img{display:block;width:48px;max-width:95%;aspect-ratio:1;object-fit:contain;margin:0 auto 4px}
  .p117-options p{font-size:13px;color:#bbb;line-height:1.5;margin:9px 0 14px}
  .st-day-guide.p117-enabled>:not(.p117-options):not(.st-day-bg-tab):not(.st-day-bg-options){display:none!important}
  .p117-zoom{cursor:default;display:block;width:100%;height:100%;touch-action:auto}
  .p117-shade{position:absolute;inset:0;background:rgba(0,0,0,.89)}
  .p119-stage{position:absolute;inset:0;touch-action:none;cursor:grab;transform-origin:50% 50%}
  .p119-stage canvas{display:block;width:100%;height:100%;max-width:none;max-height:none;touch-action:none}
  .p119-replay{position:absolute;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);font:22px system-ui;background:#10101499;color:white;width:43px;height:43px;padding:0;border-radius:50%;border:1px solid #ffffff40}
  .p119-replay[hidden]{display:none}
  .p117-pop{position:fixed;z-index:5;box-sizing:border-box;width:max-content;min-width:144px;max-width:min(280px,83vw);background:#252731f5;border:1px solid #ffffff29;color:#fff;box-shadow:0 9px 38px #0006;padding:12px 16px;border-radius:19px;text-align:left;cursor:auto;animation:p117-in .16s ease-out}
  .p117-pop:after{position:absolute;content:'';width:12px;height:12px;background:#252731;transform:rotate(45deg);left:calc(var(--tip) - 6px);bottom:-6px}
  .p117-pop.below:after{bottom:auto;top:-6px}
  .p117-pop small{display:block;color:#bfbfce;font:12px system-ui}
  .p117-pop strong{display:block;font:600 16px system-ui;margin:4px 20px 0 0;overflow-wrap:anywhere}
  .p117-pop p{max-height:min(22vh,180px);overflow:auto;touch-action:pan-y;overscroll-behavior:contain;margin:5px 0 0;color:#e0e0ec;font:14px/1.42 system-ui;white-space:pre-wrap;overflow-wrap:anywhere}
  .p117-pop p:empty,.p117-pop[hidden]{display:none}
  .p117-pop button{position:absolute;right:3px;top:2px;padding:0;width:34px;min-height:32px;font-size:20px;border:none;background:none;color:#bbb}
  @keyframes p117-in{from{opacity:0;transform:translateY(5px)}}
  `;
  document.head.append(planetCSS);
  function planetSettings(body,changed){
    const prefs=planetPrefs(),box=document.createElement('section');box.className='p117-options';
    box.innerHTML='<h3>В календаре</h3><div class="p117-switch"><button>Сквиш дня</button><button>Планета дня</button></div><div class="p117-more"><canvas class="p119-preview" width="196" height="196" hidden></canvas><label>Размер планеты<output></output><input type="range" aria-label="Размер планеты" min="65" max="112"></label><label>Размер отметок<output></output><input type="range" aria-label="Размер отметок" min="45" max="165"></label><label>Размер путешественника<output></output><input type="range" aria-label="Размер путешественника" min="60" max="160"></label><h3>Вид планеты</h3><div class="p117-list"></div><p></p><h3>Путешественник</h3><div class="p117-switch"><button>Девочка</button><button>Мальчик</button></div><p>Коснись центральной планеты или повторно нажми выбранное число в календаре месяца. Вращай пальцем, коснись предмета или звезды, чтобы открыть запись.</p></div>';
    body.prepend(box);
    const [modes,people]=box.querySelectorAll('.p117-switch'),list=box.querySelector('.p117-list');
    let timer;
    const preview=box.querySelector('.p119-preview');
    function showPreview(){
      if(!prefs.active||!box.isConnected)return;
      const data=C.getData(),day=daySelected||dayKey(new Date()),r=dayRows(data).get(day);
      planetLibrary().then(()=>{if(box.isConnected&&prefs.active&&!dayZoom){snapshotPlanet(preview,prefs,day,planetRows(data,r));preview.hidden=false}}).catch(()=>{preview.hidden=true})
    }
    for(const [i,k] of ['radius','marks','traveller'].entries()){
      const input=box.querySelectorAll('input')[i],out=box.querySelectorAll('output')[i];input.value=Math.round(prefs[k]*100);out.textContent=input.value+'%';
      input.oninput=()=>{prefs[k]=+input.value/100;out.textContent=input.value+'%';update(true)}
    }
    function update(save){
      clearTimeout(timer);if(prefs.active)timer=setTimeout(showPreview,110);

      if(save){const key=planetKey();planetTemp.set(key,{...prefs});try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}changed()}
      body.classList.toggle('p117-enabled',prefs.active);box.querySelector('.p117-more').hidden=!prefs.active;
      for(const [set,n] of [[modes,+prefs.active],[people,+!prefs.girl],[list,planetThemes.findIndex(t=>t[0]===prefs.world)]])
        Array.from(set.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
      box.querySelector('p').textContent=planetThemes.find(t=>t[0]===prefs.world).slice(1).join(' · ');
    }
    planetThemes.forEach(([id,name])=>{const b=document.createElement('button'),img=new Image();img.src=planetImages[id];img.alt='';b.append(img,name);b.onclick=()=>{prefs.world=id;update(true)};list.append(b)});
    for(let i=0;i<2;i++){modes.children[i].onclick=()=>{prefs.active=!!i;update(true)};people.children[i].onclick=()=>{prefs.girl=!i;update(true)}}
    for(const b of box.querySelectorAll('button'))b.type='button';update(false);

  }
  function planetLibrary(){
    function load(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;
      let timer=setTimeout(()=>{s.remove();reject(Error('timeout'))},18000);
      s.onload=()=>{clearTimeout(timer);resolve()};s.onerror=()=>{clearTimeout(timer);reject(Error(src))};document.head.append(s)})}
    if(!planetLoad)planetLoad=(async()=>{
      if(!window.SetkaPlanetThree)await load('standalone-planet-three-v1.js?v=117');
      if(!window.SetkaDayPlanet)await load('standalone-planet-v1.js?v=123');
      if(!window.SetkaDayPlanet)throw Error('planet')
    })().catch(e=>{planetLoad=null;throw e});
    return planetLoad
  }
  const thumbCache=new Map(),thumbQueue=new Map();
  let thumbFrame=0,thumbOwner;
  function rememberThumb(key,c){
    thumbCache.delete(key);
    if(thumbCache.size>=100)thumbCache.delete(thumbCache.keys().next().value);
    thumbCache.set(key,c)
  }
  function thumbKey(config,rows){
    return JSON.stringify([config.world,config.girl,config.radius,config.marks,config.traveller,config.today,config.future,rows.dialTimeline,rows.map(r=>[r.kind,r.minute,r.all,r.value,r.metric,r.kind==='event'||r.kind==='state'?r.text:null,r.samples])])
  }
  function planetConfig(prefs,k){
    const today=dayKey(new Date());
    return {...prefs,today:k===today,future:k>today}
  }
  function snapshotPlanet(view,prefs,k,rows){
    const canvas=planetSurface??=document.createElement('canvas');
    try{window.SetkaDayPlanet.mount(canvas,rows,prefs.world,prefs.girl,planetConfig(prefs,k),view)}
    finally{planetMount?.engine.repaint()}
  }
  function queueThumb(orbit,prefs,k,rows){
    const config=planetConfig(prefs,k);
    // Cache pixels only. No note bodies or personal records in the cache key.
    const key=thumbKey(config,rows);
    const draw=view=>{if(!orbit.isConnected||!orbit.classList.contains('p117'))return;
      const c=document.createElement('canvas');c.width=c.height=196;c.getContext('2d').drawImage(view,0,0);orbit.replaceChildren(c)};
    if(thumbCache.has(key)){draw(thumbCache.get(key));if(!config.today)return}
    if(!thumbQueue.has(key))thumbQueue.set(key,{prefs,k,rows,targets:[]});
    thumbQueue.get(key).targets.push({draw,orbit});
    pumpThumbs()
  }
  function pumpThumbs(){
    if(thumbFrame||!thumbQueue.size||dayZoom)return;
    thumbFrame=requestAnimationFrame(()=>{
      thumbFrame=0;if(dayZoom)return;
      const next=thumbQueue.entries().next().value;if(!next)return;
      const [key,task]=next;thumbQueue.delete(key);
      try{if(task.targets.some(t=>t.orbit.isConnected)){
        const c=document.createElement('canvas');snapshotPlanet(c,task.prefs,task.k,task.rows);
        rememberThumb(key,c);for(const {draw} of task.targets)draw(c)
      }}finally{pumpThumbs()}
    })
  }
  function stopPlanet(){
    planetPending=null;thumbQueue.clear();cancelAnimationFrame(thumbFrame);thumbFrame=0;
    if(planetMount){planetMount.watch.disconnect();
      const {engine,canvas,key}=planetMount;
      if(canvas.isConnected&&canvas.width===196&&key){
        const c=document.createElement('canvas');c.width=c.height=196;
        engine.repaint();c.getContext('2d').drawImage(canvas,0,0);rememberThumb(key,c)
      }
      planetMount.engine.destroy();planetMount.canvas.remove();planetMount=null}
  }
  function planetDate(btn,prefs,k,mark,d,row,live){
    const owner=planetKey();if(thumbOwner!==owner){thumbOwner=owner;thumbCache.clear()}
    const orbit=btn.querySelector('.st-day-orbit');orbit.classList.add('p117');orbit.replaceChildren();
    if(!live){
      planetLibrary().then(()=>{if(orbit.isConnected)queueThumb(orbit,prefs,k,planetRows(d,row))}).catch(()=>{});
      return
    }
    if(!btn.getAttribute('aria-label')?.includes('увеличить планету'))btn.setAttribute('aria-label',btn.getAttribute('aria-label')+', увеличить планету дня');
    const req={btn,orbit};planetPending=req;
    req.ready=planetLibrary().then(()=>{
      if(planetPending!==req||!orbit.isConnected)return;
      const canvas=planetSurface??=document.createElement('canvas');orbit.append(canvas);
      const rows=planetRows(d,row),config=planetConfig(prefs,k),key=thumbKey(config,rows);
      const engine=window.SetkaDayPlanet.mount(canvas,rows,prefs.world,prefs.girl,config);
      const watch=new MutationObserver(()=>{if(!orbit.isConnected&&planetMount?.orbit===orbit){dayZoom?.cleanup(false);stopPlanet()}});
      watch.observe(document.getElementById('st34Layer')?.parentNode||document.body,{subtree:true,childList:true});
      planetMount={engine,canvas,orbit,watch,key};return planetMount
    }).catch(()=>{if(planetPending===req){planetSurface?.remove();planetSurface=null}});
  }
  async function openPlanet(btn){
    if(dayZoom||!btn.isConnected)return;
    const req=planetPending;if(!req||req.btn!==btn)return;
    const mounted=await req.ready;
    if(dayZoom||!btn.isConnected||req!==planetPending)return;
    if(!mounted){C.inlineStatus(btn.closest('.st-day-calendar'),'Не удалось открыть 3D. Проверь доступность WebGL или выбери сквиш дня в настройках.','error');return}
    const {canvas,orbit,engine}=mounted,layer=document.getElementById('st34Layer'),prior=layer?.inert,was=document.activeElement;
    const overlay=document.createElement('div');overlay.className='st-day-zoom-overlay p117-zoom';overlay.tabIndex=-1;
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Планета дня');
    overlay.innerHTML='<div class="p117-shade"></div><div class="p119-stage"></div><button hidden class="p119-replay" aria-label="Показать ход дня">▷</button><div role="status" hidden class="p117-pop"><small></small><strong></strong><p></p><button aria-label="Закрыть карточку">×</button></div>';
    const q=s=>overlay.querySelector(s),visual=q('.p119-stage'),shade=q('.p117-shade'),card=q('.p117-pop'),tour=q('.p119-replay');
    const backdrop=document.getElementById('st34SheetBackdrop'),priorBackdrop=backdrop?.inert;
    if(backdrop)backdrop.inert=true;
    overlay.addEventListener('click',e=>e.stopPropagation());
    const from=orbit.getBoundingClientRect();document.body.append(overlay);visual.append(canvas);orbit.style.visibility='hidden';if(layer)layer.inert=true;
    const to=visual.getBoundingClientRect(),small='translate('+(from.left+from.width/2-to.left-to.width/2)+'px,'+(from.top+from.height/2-to.top-to.height/2)+'px) scale('+(from.width/Math.max(Math.min(to.width,to.height),1))+')',full='none';
    const duration=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0:280;
    visual.style.transform=full;visual.animate?.([{transform:small},{transform:full}],{duration,easing:'cubic-bezier(.2,.72,.2,1)'});
    shade.animate?.([{opacity:0},{opacity:1}],{duration});
    let closing=false,done=false;
    const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(card.hidden)cleanup();else card.querySelector('button').click()}};
    function finish(){if(done)return;done=true;document.removeEventListener('keydown',key,true);
      if(planetMount===mounted){orbit.append(canvas);orbit.style.visibility='';engine.shrink()}
      overlay.remove();if(layer)layer.inert=prior;if(backdrop)backdrop.inert=priorBackdrop;
      const focus=was?.isConnected&&layer?.contains(was)?was:btn;
      if(focus.isConnected)focus.focus({preventScroll:true});dayZoom=null;pumpThumbs()}
    function cleanup(animate=true){
      if(!animate||!duration||!visual.animate){finish();return}
      if(closing)return;closing=true;visual.style.pointerEvents='none';tour.hidden=card.hidden=true;
      visual.animate([{transform:full},{transform:small}],{duration,fill:'forwards'});shade.animate([{opacity:1},{opacity:0}],{duration,fill:'forwards'});setTimeout(finish,duration)
    }
    dayZoom={overlay,cleanup,day:btn.dataset.day,svg:orbit};
    engine.expand({tour,card},cleanup);
    shade.onclick=()=>cleanup();document.addEventListener('keydown',key,true);overlay.focus({preventScroll:true})
  }
  // The selected calendar SVG is temporarily reparented, rather than
  // redrawn. Its gradients, paths, data and live rotation remain identical.
  // One actual play start per recorded session on this date. Multiple
  // pattern exposures belonging to that session are not extra starts.
  function dayZoomPlayStarts(row,minuteOfDay){
    return window.SetkaObservationsV1.visiblePlayPeriods(row?.playPeriods).map(g=>minuteOfDay(g.startedAt,g.localOffsetMinutes)).filter(m=>Number.isFinite(m)&&m>=0&&m<1440).sort((a,b)=>a-b)
  }
  // A sustained plasma arc: replace the irregular channel discretely,
  // never tween it into a slowly moving wave. Endpoints and luminosity
  // remain fixed; only its very narrow interior channel changes shape.
  function dayZoomArcPath(minute,seed,variant=0,anchor){
    let rng=(Math.imul(seed+1,0x9e3779b1)^Math.imul(variant+1,0x85ebca6b)^Math.floor(minute*60000))>>>0;
    const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
    const angle=minute*Math.PI/720,endX=110+106*Math.sin(angle),endY=110-106*Math.cos(angle),dx=endX-anchor.x,dy=endY-anchor.y,length=Math.hypot(dx,dy),ux=dx/Math.max(length,.001),uy=dy/Math.max(length,.001),nx=-uy,ny=ux;
    const segments=Math.max(14,Math.ceil(length/1.5)),phase=random()*Math.PI*2,phase2=random()*Math.PI*2;
    const bend=(random()*2-1)*Math.min(1.65,length*.035),points=[];
    let drift=0;
    for(let k=0;k<=segments;k++){
      const t=k/segments,fixed=k===0||k===segments,p=fixed?t:t+(random()-.5)*.42/segments;
      // Correlated small deviations and irregular, much finer plasma turbulence,
      // instead of a chain of alternating sawtooth corners.
      drift=drift*.68+(random()*2-1)*.27;
      const envelope=Math.pow(Math.sin(Math.PI*t),.6);
      const side=fixed?0:envelope*(bend*Math.sin(Math.PI*t)+.36*Math.sin(t*Math.PI*3+phase)+.16*Math.sin(t*Math.PI*9+phase2)+drift+(random()-.5)*.13);
      points.push(fixed?(k===0?[anchor.x,anchor.y]:[endX,endY]):[anchor.x+length*p*ux+side*nx,anchor.y+length*p*uy+side*ny])
    }
    const fmt=p=>p.map(v=>v.toFixed(3)).join(" ");let path="M"+fmt(points[0]);
    for(let k=0;k<points.length-1;k++){
      const p=points[k],q=points[k+1],prev=points[Math.max(0,k-1)],next=points[Math.min(points.length-1,k+2)],tension=.135;
      const c1=p.map((v,j)=>v+(q[j]-prev[j])*tension),c2=q.map((v,j)=>v-(next[j]-p[j])*tension);
      path+=" C"+fmt(c1)+" "+fmt(c2)+" "+fmt(q)
    }
    return path
  }
  // Sample actual rendered SVG paths once, in each rotating layer's own
  // coordinate system. Transform only the query point each animation frame.
  const dayArcXY=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
  function dayArcClosestSample(groups,target){
    let best=null,bestD=Infinity;
    for(const g of groups){
      const q=dayArcXY(g.inverse,target.x,target.y),scale=g.matrix.a*g.matrix.a+g.matrix.b*g.matrix.b;
      for(const shape of g.shapes){
        const pts=shape.points;
        for(let i=0;i<pts.length;i+=2){
          const dx=pts[i]-q.x,dy=pts[i+1]-q.y,d=(dx*dx+dy*dy)*scale;
          if(d<bestD){bestD=d;best={g,shape,index:i/2,q}}
        }
      }
    }
    return best
  }
  function dayArcGeometry(source){
    const result=[];
    for(const layer of source.querySelectorAll(".st-footprint-layer")){
      const ctm=layer.getScreenCTM?.();if(!ctm)continue;
      let inv;try{inv=ctm.inverse()}catch(_){continue}
      const shapes=[];
      for(const el of layer.querySelectorAll("ellipse,path")){
        if(el.closest("defs,mask,clipPath"))continue;
        try{
          const length=el.getTotalLength(),matrix=inv.multiply(el.getScreenCTM());
          if(!(length>0)||!Number.isFinite(length))continue;
          const count=Math.max(8,Math.ceil(length/1.15)),step=length/count,points=new Float32Array((count+1)*2);
          for(let i=0;i<=count;i++){const p=el.getPointAtLength(i*step),v=dayArcXY(matrix,p.x,p.y);points[i*2]=v.x;points[i*2+1]=v.y}
          shapes.push({el,length,step,matrix,points})
        }catch(_){}
      }
      if(shapes.length)result.push({layer,shapes})
    }
    return result
  }
  function dayArcAnchor(best){
    const {g,shape,index,q}=best;
    // Refine the winning sample on the exact path, not on a polygonal
    // approximation, so the luminous tip is always on the stroke.
    const at=t=>{const p=shape.el.getPointAtLength(t);return dayArcXY(shape.matrix,p.x,p.y)};
    const dist=t=>{const p=at(t);return (p.x-q.x)**2+(p.y-q.y)**2};
    let lo=Math.max(0,(index-1)*shape.step),hi=Math.min(shape.length,(index+1)*shape.step);
    for(let i=0;i<10;i++){const a=lo+(hi-lo)/3,b=hi-(hi-lo)/3;if(dist(a)<dist(b))hi=b;else lo=a}
    const candidates=[lo,hi,(lo+hi)/2,index*shape.step],t=candidates.reduce((a,b)=>dist(a)<=dist(b)?a:b);
    const p=at(t);return dayArcXY(g.matrix,p.x,p.y)
  }
  function dayZoomDetails(row,mark,reduced,source){
    const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 220 220");svg.setAttribute("class","st-day-zoom-details");svg.setAttribute("aria-hidden","true");
    const minutes=dayZoomPlayStarts(row,window.SetkaObservationsV1.minuteOfDay);
    // Exact coincident starts share one endpoint; no artificial angle shifts.
    const unique=[...new Set(minutes)],glowId="st-day-plasma-glow-"+(++dayFootprintSvgSerial);
    let html='<g class="st-day-zoom-hours">';
    for(let h=0;h<24;h++){
      const a=h*Math.PI/12,ux=Math.sin(a),uy=-Math.cos(a),major=h%6===0;
      html+='<path d="M'+(110+110*ux).toFixed(3)+' '+(110+110*uy).toFixed(3)+' L'+(110+(major?113:111.7)*ux).toFixed(3)+' '+(110+(major?113:111.7)*uy).toFixed(3)+'"/>';
      if(major)html+='<text x="'+(110+120*ux).toFixed(3)+'" y="'+(110+120*uy).toFixed(3)+'">'+String(h).padStart(2,"0")+'</text>';
    }
    html+='</g><defs><filter id="'+glowId+'" filterUnits="userSpaceOnUse" x="-8" y="-8" width="236" height="236" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation=".68"/></filter></defs><g fill="none" stroke-linecap="round" stroke-linejoin="round">';
    unique.forEach((minute,i)=>{
      const a=minute*Math.PI/720,x=(110+106*Math.sin(a)).toFixed(3),y=(110-106*Math.cos(a)).toFixed(3);
      const id="st-day-arc-"+(++dayFootprintSvgSerial);
      html+='<defs><path id="'+id+'" data-arc-path="'+i+'"/></defs><g class="st-day-play-arc" data-arc-index="'+i+'" visibility="hidden" fill="none">';
      html+='<use href="#'+id+'" stroke="#477cff" stroke-width="1.12" opacity=".55" filter="url(#'+glowId+')"/><use href="#'+id+'" stroke="#8ec9ff" stroke-width=".54" opacity=".65"/><use href="#'+id+'" stroke="#f2f9ff" stroke-width=".23" opacity=".98"/>';
      html+='<circle cx="'+x+'" cy="'+y+'" r=".85" fill="#88baff" opacity=".55" filter="url(#'+glowId+')"/><circle cx="'+x+'" cy="'+y+'" r=".29" fill="#effaff" opacity=".9"/></g>';
    });
    svg.innerHTML=html+'</g>';
    const arcs=unique.map((minute,i)=>({minute,i,target:{x:110+106*Math.sin(minute*Math.PI/720),y:110-106*Math.cos(minute*Math.PI/720)},path:svg.querySelector('[data-arc-path="'+i+'"]'),group:svg.querySelector('[data-arc-index="'+i+'"]')}));
    let frameId=0,stopped=true,geometry=null;
    const central=source.querySelector('g > circle[r="3"]');
    function frame(now){
      frameId=0;if(stopped||!svg.isConnected)return;
      const screen=svg.getScreenCTM?.();
      if(screen){
        try{
          const inverse=screen.inverse();geometry??=dayArcGeometry(source);
          const groups=[];
          for(const g of geometry){const ctm=g.layer.getScreenCTM?.();if(!ctm)continue;const matrix=inverse.multiply(ctm);groups.push({...g,matrix,inverse:matrix.inverse()})}
          for(const arc of arcs){
            const best=dayArcClosestSample(groups,arc.target);let anchor=best?dayArcAnchor(best):null;
            if(!anchor&&central){const ctm=central.getScreenCTM?.();if(ctm)anchor=dayArcXY(inverse.multiply(ctm),Number(central.getAttribute("cx"))||0,Number(central.getAttribute("cy"))||0)}
            if(!anchor||!Number.isFinite(anchor.x)||!Number.isFinite(anchor.y)){arc.group.setAttribute("visibility","hidden");continue}
            const variant=reduced?0:Math.floor((now+arc.i*17)/46)%24;
            arc.path.setAttribute("d",dayZoomArcPath(arc.minute,arc.i,variant,anchor));
            arc.group.setAttribute("visibility","visible")
          }
        }catch(_){for(const arc of arcs)arc.group.setAttribute("visibility","hidden")}
      }
      if(!reduced)frameId=requestAnimationFrame(frame);
    }
    function start(){if(!arcs.length||!stopped)return;stopped=false;geometry=null;frame(performance.now())}
    function stop(){stopped=true;cancelAnimationFrame(frameId);frameId=0;geometry=null}
    return {svg,count:minutes.length,start,stop};
  }
  function openDayZoom(btn,row,mark){
    if(btn.querySelector(".st-day-orbit.p117")){openPlanet(btn);return}
    if(dayZoom||!btn?.isConnected)return;
    const source=btn.querySelector(".st-day-orbit"),svg=source?.querySelector("svg");
    if(!source||!svg)return;
    const start=source.getBoundingClientRect();if(start.width<=0||start.height<=0)return;
    const layer=document.getElementById("st34Layer"),oldInert=layer?.inert||false,previousFocus=document.activeElement;
    const overlay=document.createElement("div");overlay.className="st-day-zoom-overlay";overlay.tabIndex=0;overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","Сквиш дня. Коснись экрана, чтобы закрыть.");
    const shade=document.createElement("div");shade.className="st-day-zoom-shade";
    const visual=document.createElement("div");visual.className="st-day-zoom-visual";
    const computed=getComputedStyle(source),brightness=getComputedStyle(svg).filter,originalFilter=svg.style.filter,sourceVisibility=source.style.visibility;
    visual.style.background=computed.backgroundColor;visual.style.setProperty("--footprint-bg",computed.getPropertyValue("--footprint-bg").trim()||"#080808");visual.style.color=computed.color;
    // Preserve rotation phase across a change of DOM parent on every layer.
    const phases=()=>Array.from(svg.querySelectorAll(".st-footprint-layer"),g=>g.getAnimations?.().map(a=>a.currentTime)||[]);
    const restorePhases=times=>{svg.getBoundingClientRect();Array.from(svg.querySelectorAll(".st-footprint-layer")).forEach((g,i)=>g.getAnimations?.().forEach((a,j)=>{if(times[i]?.[j]!=null)try{a.currentTime=times[i][j]}catch(_){}}))};
    const phase=phases();overlay.append(shade,visual);document.body.append(overlay);visual.append(svg);svg.style.filter=brightness;restorePhases(phase);source.style.visibility="hidden";
    if(layer)layer.inert=true;
    const full="translate(-50%,-50%) scale(1)";
    visual.style.transform=full;shade.style.opacity="1";
    const originTransform=rect=>{const target=visual.offsetWidth;return "translate(calc(-50% + "+(rect.left+rect.width/2-window.innerWidth/2)+"px),calc(-50% + "+(rect.top+rect.height/2-window.innerHeight/2)+"px)) scale("+rect.width/Math.max(1,target)+")"};
    const small=originTransform(start);
    const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const details=dayZoomDetails(row,mark,reduced,svg);visual.append(details.svg);overlay.setAttribute("aria-label","Сквиш дня, "+details.count+" начал игры. Коснись экрана, чтобы закрыть.");
    let motion=null,dim=null,closing=false,finished=false;
    const timing={duration:360,easing:"cubic-bezier(.22,.75,.20,1)",fill:"both"};
    function cleanup(restoreFocus=true){
      if(finished)return;finished=true;details.stop();motion?.cancel();dim?.cancel();
      const p=phases();svg.style.filter=originalFilter;
      if(source.isConnected){source.append(svg);source.style.visibility=sourceVisibility;restorePhases(p)}
      overlay.remove();document.removeEventListener("keydown",key,true);window.removeEventListener("resize",resize);if(layer)layer.inert=oldInert;
      if(dayZoom?.overlay===overlay)dayZoom=null;
      if(restoreFocus&&btn.isConnected){const el=previousFocus?.isConnected&&layer?.contains(previousFocus)?previousFocus:btn;el.focus?.({preventScroll:true})}
    }
    function close(){
      if(closing||finished)return;closing=true;visual.classList.remove("is-detailed");details.stop();
      if(reduced||!visual.animate||!source.isConnected){cleanup();return}
      const from=getComputedStyle(visual).transform,opacity=getComputedStyle(shade).opacity;
      motion?.cancel();dim?.cancel();
      const end=originTransform(source.getBoundingClientRect());
      motion=visual.animate([{transform:from},{transform:end}],timing);
      dim=shade.animate([{opacity},{opacity:0}],timing);
      motion.finished.then(()=>cleanup(),()=>{});
    }
    function key(e){if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close()}else if(e.key==="Tab"){e.preventDefault();overlay.focus({preventScroll:true})}}
    function resize(){cleanup()}
    dayZoom={overlay,svg,day:btn.dataset.day,cleanup};
    overlay.addEventListener("click",close);document.addEventListener("keydown",key,true);window.addEventListener("resize",resize);
    overlay.focus({preventScroll:true});
    if(!reduced&&visual.animate){motion=visual.animate([{transform:small},{transform:full}],timing);dim=shade.animate([{opacity:0},{opacity:1}],timing);motion.finished.then(()=>{if(!closing&&!finished){details.start();visual.classList.add("is-detailed")}},()=>{})}else{details.start();visual.classList.add("is-detailed")}
  }
  function dayRefresh(){const wrap=window.__SETKA_SHEET_LAYOUT_V1__?.getScroller?.()||document.querySelector("#st34Layer #stBody")?.parentElement,top=wrap?.scrollTop||0;showToday(true);if(wrap)wrap.scrollTop=top}
  function daySection(parent,title,html=""){const el=document.createElement("section");el.className="st-day-card";el.innerHTML='<h3>'+esc(title)+'</h3>'+html;parent.appendChild(el);return el}
  // Both the single capsule and its two daughters occupy the same
  // outer rectangle; only the internal corners and central gap change.
  function dayLaunchOutline(width,gap,u){
    const ease=t=>t*t*(3-2*t),w=Math.max(1,width),h=52,mid=w/2,
      r=Math.min(h/2,(w-gap)/4),g=gap/2*ease(Math.max(0,(u-.76)/.24)),
      bend=r*ease(Math.min(1,u/.76)),x=mid-g,y=mid+g;
    return "M"+r+" 0 H"+(x-bend)+" Q"+x+" 0 "+x+" "+bend+" V"+(h-bend)+" Q"+x+" "+h+" "+(x-bend)+" "+h+" H"+r+" Q0 "+h+" 0 "+(h-r)+" V"+r+" Q0 0 "+r+" 0 Z M"+(y+bend)+" 0 H"+(w-r)+" Q"+w+" 0 "+w+" "+r+" V"+(h-r)+" Q"+w+" "+h+" "+(w-r)+" "+h+" H"+(y+bend)+" Q"+y+" "+h+" "+y+" "+(h-bend)+" V"+bend+" Q"+y+" 0 "+(y+bend)+" 0 Z";
  }
  function animateDayLaunch(host,toPair){
    if(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)return;
    const target=host.querySelector(".st-day-launch-pair")||host.querySelector(".st-day-action.primary");
    const width=target?.getBoundingClientRect().width||host.clientWidth*.82;if(width<60)return;
    const gap=parseFloat(getComputedStyle(host).getPropertyValue("--day-launch-gap"))||6;
    const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("class","st-day-launch-morph");svg.setAttribute("viewBox","0 0 "+width+" 52");svg.setAttribute("preserveAspectRatio","none");svg.setAttribute("aria-hidden","true");
    const outline=document.createElementNS(ns,"path");svg.append(outline);host.append(svg);host.classList.add("is-morphing");
    const t0=performance.now(),ease=t=>t*t*(3-2*t);
    function draw(t){
      const u=toPair?t:1-t,k=ease(u);
      outline.setAttribute("d",dayLaunchOutline(width,gap,u));
      const v=Math.round(250+(48-250)*k);outline.setAttribute("fill","rgb("+v+","+v+","+v+")");
    }
    function frame(now){if(!host.isConnected)return;const t=Math.min(1,(now-t0)/340);draw(t);if(t<1)requestAnimationFrame(frame);else{host.classList.remove("is-morphing");svg.remove();target?.animate?.([{opacity:.65},{opacity:1}],{duration:100,easing:"ease-out"})}}
    draw(0);requestAnimationFrame(frame)
  }
  function dayButton(parent,title,sub,fn,cls=""){const btn=action(parent,title,sub,fn);btn.type="button";btn.classList.add("st-day-action");if(cls)btn.classList.add(cls);if(cls==="primary"){const subtitle=btn.querySelector("span");subtitle?.remove();const icon=document.createElement("span");icon.className="st-day-play";icon.innerHTML=dayIcon("M9 5l11 7-11 7z");btn.prepend(icon);if(sub){const hint=document.createElement("p");hint.className="st-day-launch-hint";hint.textContent=sub;btn.after(hint)}}return btn}
  // Size text to the two-line interior, not the tile to its text.
  // Whole words are preserved; exceptionally long custom names retain their
  // full accessible name/title and are ellipsized only if they cannot fit.
  let dayStateFitObserver=null;
  function stateLabelLayout(words,width,measure){
    for(const size of [11.5,11,10.5,10,9.5,9,8.5,8]){
      let lines=1,current="",fits=true;
      for(const word of words){
        if(measure(word,size)>width){fits=false;break}
        const next=current?current+" "+word:word;
        if(measure(next,size)>width){lines++;current=word}else current=next;
        if(lines>2){fits=false;break}
      }
      if(fits)return {size,overflow:false,single:false};
    }
    return {size:8,overflow:true,single:words.some(w=>measure(w,8)>width)}
  }
  function fitDayStateLabels(grid){
    dayStateFitObserver?.disconnect();dayStateFitObserver=null;
    const ctx=document.createElement("canvas").getContext("2d");if(!ctx)return;
    function fit(){
      if(!grid.isConnected)return;
      for(const el of grid.querySelectorAll(".st-day-split-main span")){
        const width=el.clientWidth;if(width<=0)continue;
        const words=el.textContent.trim().split(/\s+/).filter(Boolean);
        const measure=(t,size)=>{ctx.font=size+'px -apple-system, BlinkMacSystemFont, "SF Pro Text", Arial, sans-serif';return ctx.measureText(t).width};
        const result=stateLabelLayout(words,width,measure);
        el.style.fontSize=result.size+"px";
        el.dataset.fitOverflow=String(result.overflow);
        el.dataset.fitSingle=String(result.single);
      }
    }
    fit();requestAnimationFrame(fit);
    if(typeof ResizeObserver==="function"){dayStateFitObserver=new ResizeObserver(fit);dayStateFitObserver.observe(grid)}
  }
  // One quick-state surface: identical rows, orbit dots, right-hand intensity and slider in Today and States.
  function mountQuickStateGrid(stateGrid,{states,stateMap,periodStates=[],canWrite=true,managing=false,openId=null,colorOf=()=>"#999",onOpen=()=>{},onMark=()=>{},onHide=()=>{},onEdit=null,draftMode=false}){
    stateGrid.replaceChildren();
    for(let start=0;start<states.length;start+=2){
      const row=document.createElement("div");row.className="st-day-split-row";stateGrid.append(row);
      const pair=states.slice(start,start+2);
      for(const st of pair){
        const prior=stateMap.get(st.id),active=prior?.selected===true,open=openId===st.id;
        const split=document.createElement("div");split.className="st-day-split"+(active?" chosen":"")+(open?" open":"");row.append(split);
        const main=document.createElement("button");main.type="button";main.className="st-day-split-main";main.disabled=!canWrite||(managing&&!onEdit);main.setAttribute("aria-label",st.name);
        const art=C.personalStateArt?.(st.name),icon=art?.[1]||"M3 12h4l3-6 4 12 3-6h4";
        const colors=periodStates.filter(x=>x.symptomId===st.id).map(x=>colorOf(x));if(colors.length)split.style.setProperty("--observation-accent",colors.at(-1));main.innerHTML=dayStateOrbit(icon,prior?.count||0,colors)+'<span>'+esc(st.name)+'</span>';main.title=st.name+(active?" · отметок: "+prior.count:"");main.setAttribute("aria-label",st.name+(active?", отметок: "+prior.count:""));if(managing){main.setAttribute("aria-label","Изменить состояние: "+st.name);main.onclick=()=>onEdit?.(st)}else main.onclick=()=>onMark(st,null);split.append(main);
        const edit=document.createElement("button");edit.type="button";edit.className="st-day-split-edit";edit.disabled=!canWrite;edit.setAttribute("aria-label","Интенсивность: "+st.name);edit.setAttribute("aria-expanded",String(open));edit.innerHTML=active&&prior.intensity!==null?esc(String(prior.intensity)):dayIcon("M3 12h8 M17 12h4 M14 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z");
        if(canWrite&&managing){edit.classList.add("st-day-dashboard-hide");edit.innerHTML=dashboardActionBadge("close");edit.setAttribute("aria-label","Скрыть с дашборда: "+st.name);edit.removeAttribute("aria-expanded");edit.onclick=()=>onHide(st);split.append(edit)}else if(!canWrite&&prior?.intensity==null){edit.classList.add("history-empty");edit.textContent="";edit.setAttribute("aria-label","Отмечено без оценки")}else{edit.onclick=()=>{openId=open?null:st.id;onOpen(openId)};split.append(edit)}
      }
      if(canWrite&&!managing&&pair.some(st=>st.id===openId)){
        const st=pair.find(st=>st.id===openId),prior=stateMap.get(st.id),art=C.personalStateArt?.(st.name);
        const editor=document.createElement("div");editor.className="st-day-inline st-day-intensity-editor";stateGrid.append(editor);
        editor.innerHTML='<div class="st-day-intensity-head">'+dayIcon(art?.[1]||"M3 12h4l3-6 4 12 3-6h4")+'<b>'+esc(st.name)+'</b><output></output><button type="button" class="st-day-intensity-close" aria-label="Закрыть">×</button></div><div class="st-day-intensity-rail"><div class="st-day-intensity-track"></div><div class="st-day-intensity-dots" aria-hidden="true"></div><div class="st-day-intensity-thumb-lane" aria-hidden="true"><div class="st-day-intensity-thumb"></div></div><input type="range" min="0" max="10" step="1" aria-label="'+esc(st.name)+': интенсивность"></div><div class="st-day-intensity-labels"><span>Слабо</span><span>Очень сильно</span></div><div class="st-day-intensity-actions"><button type="button" class="st-day-chip">Без оценки</button><button type="button" class="st-day-chip chosen">Отметить</button></div>';
        const rail=editor.querySelector(".st-day-intensity-rail"),range=rail.querySelector("input"),dots=rail.querySelector(".st-day-intensity-dots"),out=editor.querySelector("output");
        let draft=draftMode?prior?.intensity??null:null;range.value=String(draft??5);
        for(let n=0;n<=10;n++){const dot=document.createElement("i");dots.append(dot)}
        const [without,save]=editor.querySelectorAll(".st-day-intensity-actions button");
        function paint(){rail.style.setProperty("--intensity-progress",(Number(range.value)*10)+"%");rail.classList.toggle("unrated",draft===null);for(const [n,dot] of [...dots.children].entries())dot.classList.toggle("lit",draft!==null&&n<=draft);out.textContent=draft===null?"—":draft+"/10";save.disabled=draft===null}
        range.addEventListener("input",()=>{draft=Number(range.value);paint()});range.addEventListener("change",()=>{draft=Number(range.value);paint()});let draggingTouch=false;const beginDrag=()=>rail.classList.add("dragging");function endDrag(commit=false){if(commit&&draft===null&&rail.classList.contains("dragging")){draft=Number(range.value);paint()}rail.classList.remove("dragging")}range.addEventListener("pointerdown",beginDrag);range.addEventListener("pointerup",()=>{if(!draggingTouch)endDrag(true)});for(const type of ["pointercancel","lostpointercapture","blur"])range.addEventListener(type,()=>{if(!draggingTouch)endDrag()});range.addEventListener("touchstart",()=>{draggingTouch=true;beginDrag()},{passive:true});range.addEventListener("touchend",()=>{draggingTouch=false;endDrag(true)},{passive:true});range.addEventListener("touchcancel",()=>{draggingTouch=false;endDrag()},{passive:true});range.addEventListener("mouseleave",e=>{if(!draggingTouch&&!e.buttons)endDrag()});
        editor.querySelector(".st-day-intensity-close").onclick=()=>{openId=null;onOpen(openId)};
        without.onclick=()=>onMark(st,null,true);save.onclick=()=>{if(draft!==null)onMark(st,draft,true)};if(draftMode){editor.querySelector(".st-day-intensity-actions").hidden=true;range.addEventListener("change",()=>onMark(st,Number(range.value),true));range.addEventListener("pointerup",()=>{if(draft===null)onMark(st,Number(range.value),true)})}paint()
      }
    }
    fitDayStateLabels(stateGrid);
  }
  C.mountQuickStateGrid=mountQuickStateGrid;
  C.getTodayStateView=()=>{const d=C.getData(),day=dayKey(new Date()),r=dayRows(d).get(day),periodStates=dayStateObservations(r);return {day,stateMap:activeDayStates(r,periodStates),periodStates,mood:dayMoodScore(r),colorOf:x=>observationColor(r,x,"state")}};
  C.applyQuickStateTheme=applyDayMoodTheme;

  const TODAY_BG_STYLES=[["classic","Классический"],["atmosphere","Живая атмосфера"],["horizon","Живой горизонт"],["glass","Цветное стекло"],["flows","Световые потоки"]];
  const todayBgKey=()=>scopedDayKey("setka:today-background:v1");
  const todayBgMemory=new Map();
  function todayBgPrefs(){
    const key=todayBgKey();let p=todayBgMemory.get(key);
    if(!p)try{p=JSON.parse(localStorage.getItem(key)||"null")}catch(_){}
    return {mode:TODAY_BG_STYLES.some(x=>x[0]===p?.mode)?p.mode:"classic",level:Number.isFinite(p?.level)?Math.max(0,Math.min(100,p.level)):55,motion:p?.motion===true,markFill:Number.isFinite(p?.markFill)?Math.max(0,Math.min(45,p.markFill)):17}
  }
  function todayBgColors(row){
    // Chronological observations from the same day projection, never inferred from notes.
    const values=visibleDayMoods(row).map(e=>e.payload.value).filter(v=>DAY_MOOD_COLORS[v]);
    const sequence=values.filter((v,i)=>i===0||v!==values[i-1]);
    const hasMarks=sequence.length>0||dayStateObservations(row).length>0||dayEventObservations(row).length>0||!!(row?.notes?.length||row?.ms||row?.pulse||row?.sessions?.length);
    return {active:hasMarks,colors:sequence.map(v=>DAY_MOOD_COLORS[v])}
  }
  function paintTodayBackground(el,p,info){
    if(!el)return;
    const strength=p.level/100;
    el.style.setProperty("--today-mark-fill",p.markFill+"%");
    const mode=info.active&&strength>0?p.mode:"classic";
    el.dataset.todayBg=mode;el.dataset.bgMotion=String(mode!=="classic"&&p.motion);
    const palette=info.colors.length?info.colors:["#a0a4b2"];
    const sample=i=>palette[Math.round(i*(palette.length-1)/4)];
    const rgba=(c,a)=>{const n=parseInt(c.slice(1),16);return "rgba("+(n>>16)+","+((n>>8)&255)+","+(n&255)+","+Math.max(0,Math.min(1,a*strength)).toFixed(3)+")"};
    for(const [i,k] of ["a","b","c","d","e"].entries())el.style.setProperty("--bg-"+k,rgba(sample(i),p.mode==="flows"?.44:p.mode==="horizon"?.36:.46));
    el.style.setProperty("--bg-sun",rgba(sample(1),.63));
    el.style.setProperty("--bg-glass-a",rgba(sample(0),.26));
    el.style.setProperty("--bg-glass-b",rgba(sample(4),.14));
  }
  function applyTodayBackground(el,row){paintTodayBackground(el.closest("#st34Layer")||el,todayBgPrefs(),todayBgColors(row))}
  function todayBackgroundSettings(body){
    const p=todayBgPrefs(),box=document.createElement("section");box.className="st-day-bg-options";
    box.innerHTML='<h3>Фон</h3><p>Цвета выбранного дня. Рамки отметок сохраняют свои исходные цвета.</p><div class="st-day-bg-choices"></div><div class="st-day-bg-preview" aria-label="Предпросмотр фона"><div class="st-day-bg-preview-orb">◉</div><div class="st-day-bg-preview-row"><span class="st-bg-sample-mark is-marked" style="--sample-accent:#4fd39a">Усталость</span><span class="st-bg-sample-mark is-marked" style="--sample-accent:#c45cff">Прогулка</span><span class="st-bg-sample-mark">Работа</span></div></div><p>Пример отмеченных и неотмеченных элементов — не запись в дневнике.</p><label>Интенсивность фона <output></output><input class="st-day-guide-range" type="range" min="0" max="100" step="1" aria-label="Интенсивность фона"></label><label>Насыщенность отметок <output data-mark-fill-output></output><input class="st-day-guide-range" type="range" min="0" max="45" step="1" data-mark-fill aria-label="Насыщенность отметок"></label><label class="st-bg-motion">Плавное движение<input type="checkbox" aria-label="Плавное движение фона"></label>';
    const toggle=document.createElement("button");toggle.type="button";toggle.className="st-day-bg-tab";toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-controls","stTodayBackgroundOptions");toggle.innerHTML='<span>Фон</span><span aria-hidden="true">⌄</span>';box.id="stTodayBackgroundOptions";box.hidden=true;toggle.onclick=()=>{box.hidden=!box.hidden;toggle.setAttribute("aria-expanded",String(!box.hidden));toggle.lastElementChild.textContent=box.hidden?"⌄":"⌃"};body.prepend(toggle,box);
    const choices=box.querySelector(".st-day-bg-choices"),range=box.querySelector('input[type="range"]'),motion=box.querySelector('input[type="checkbox"]'),out=box.querySelector("output"),preview=box.querySelector(".st-day-bg-preview");
    const selectedPage=document.querySelector("#st34Layer #stBody.st-day-page:not(.st-journal-page)");
    const selectedDate=selectedPage?.dataset.renderedDay||daySelected||dayKey(new Date());
    const selectedColors=todayBgColors(dayRows(C.getData()).get(selectedDate));
    const markRange=box.querySelector("[data-mark-fill]"),markOut=box.querySelector("[data-mark-fill-output]");
    range.value=String(p.level);motion.checked=p.motion;markRange.value=String(p.markFill);
    for(const [id,label] of TODAY_BG_STYLES){const btn=document.createElement("button");btn.type="button";btn.dataset.bgChoice=id;const swatch=document.createElement("i");swatch.setAttribute("aria-hidden","true");btn.append(swatch,document.createTextNode(label));btn.onclick=()=>{p.mode=id;update(true)};choices.append(btn)}
    function update(save){
      if(save){const key=todayBgKey();todayBgMemory.set(key,{...p});try{localStorage.setItem(key,JSON.stringify(p))}catch(_){}}
      out.textContent=p.level+"%";markOut.textContent=p.markFill+"%";
      for(const btn of choices.children)btn.setAttribute("aria-pressed",String(btn.dataset.bgChoice===p.mode));
      paintTodayBackground(preview,p,{active:true,colors:[DAY_MOOD_COLORS[2],DAY_MOOD_COLORS[3],DAY_MOOD_COLORS[4],DAY_MOOD_COLORS[5]]});
      const page=document.querySelector("#st34Layer #stBody.st-day-page:not(.st-journal-page)");
      if(save&&page&&page.dataset.renderedDay===selectedDate)paintTodayBackground(page.closest("#st34Layer")||page,p,selectedColors);
    }
    range.oninput=()=>{p.level=Number(range.value);update(true)};markRange.oninput=()=>{p.markFill=Number(markRange.value);update(true)};motion.onchange=()=>{p.motion=motion.checked;update(true)};update(false)
  }

  // Information uses the very same SVG renderer as real recorded days.
  // All controls below are a local demonstration, never research events.
  function showTodayInfo(trigger,settings=false){
    if(document.getElementById("st34InfoOverlay"))return;
    const overlay=document.createElement("div");overlay.id="st34InfoOverlay";overlay.style.cssText="align-items:center;background:transparent;backdrop-filter:none;-webkit-backdrop-filter:none";
    const sheet=document.createElement("div");sheet.className="st34-sheet";sheet.setAttribute("role","dialog");sheet.setAttribute("aria-modal","true");sheet.setAttribute("aria-label",settings?"Настройки дня":"Информация о вкладке Сегодня");
    const head=document.createElement("div");head.className="st34-sheet-head";head.innerHTML='<h2>'+(settings?'Настройки дня':'Сегодня')+'</h2><button type="button" class="st34-close" aria-label="Закрыть">×</button>';
    const body=document.createElement("div");body.className="st-day-guide";
    const flagsNames=["Настроение","Состояния","События","Заметка","Биосквиш","Сессии"];
    const arts=["M8 14q4 4 8 0 M9 9h.1 M15 9h.1 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0","M2 7q4-5 10 0t10 0 M2 12q4-5 10 0t10 0 M2 17q4-5 10 0t10 0","M5 5h14v14H5z M8 3v4 M16 3v4 M5 10h14","M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5","M3 12h5l2-5 4 10 2-5h5 M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6z"];
    const empty=[false,false,false,false,false,false];
    let styleId=readDayFootprintStyle(),savedStyle=styleId,lastPaintedStyle=null,level=readDayColor(),savedLevel=level,frameColor=readDayFrameColor(),savedFrame=frameColor,frameLevel=readDayFrameLevel(),savedFrameLevel=frameLevel;const examples=[];
    function mark(minutes=0,mood=null,flags=empty,force=false){return {minutes,mood,flags,played:force||minutes>0,active:force||minutes>0||flags.some(Boolean),timeline:{moods:mood===null?[]:[{minute:480,value:mood}],hours:flags.flatMap((v,i)=>v?[{hour:8+i*2,value:mood}]:[])}}}
    function glyph(m,example=false){const index=example?examples.push(m)-1:null;return '<span class="st-day-guide-glyph" style="color:'+dayMoodColor(m.mood,level)+'"'+(example?' data-guide-example="'+index+'"':"")+'>'+dayFootprintSvg(m,styleId,1440,level)+'</span>'}
    function section(title,html=""){body.insertAdjacentHTML("beforeend",'<h3>'+esc(title)+'</h3>'+html)}
    function rule(){body.insertAdjacentHTML("beforeend",'<div class="st-day-guide-rule"></div>')}
    function legend(symbol,title,copy){body.insertAdjacentHTML("beforeend",'<div class="st-day-guide-legend">'+symbol+'<div><b>'+esc(title)+'</b><p>'+esc(copy)+'</p></div></div>')}
    if(!settings){
    body.innerHTML='<p>Здесь можно наблюдать за собой и своим днём: отмечать настроение, состояния, события, сохранять мысли и проводить время со сквишами.</p><p>Необязательно отмечать всё. Выбирай то, что важно для тебя, в удобное для тебя время.</p><p>Все твои наблюдения собираются в единую историю, а каждый день приобретает свой уникальный рисунок — сквиш дня.</p>';
    rule();
    const guideFlags=[true,true,true,true,true,true];
    const preview=(html)=>'<div class="st-guide-preview" data-demo-only="1">'+html+'</div>';
    function block(title,html,copy){body.insertAdjacentHTML("beforeend",'<section class="st-guide-block"><h3>'+esc(title)+'</h3>'+preview(html)+copy+'</section>');rule()}
    function agreedBlock(title,html){body.insertAdjacentHTML("beforeend",'<section class="st-guide-block"><h3>'+esc(title)+'</h3>'+html+'</section>');rule()}
    const gesture=(kind)=>{
      const hand='<path d="M36 58V38a5 5 0 0 1 10 0v17l12-3 11 8v10q-1 10-12 13H42L26 65q-5-8 1-10 5-2 9 3Z"/>';
      const arrows='<path d="M10 47h14 M15 42l-5 5 5 5 M80 47H66 M75 42l5 5-5 5"/>';
      const circles=kind==="month"?Array.from({length:15},(_,i)=>'<circle cx="'+(17+i%5*14)+'" cy="'+(10+Math.floor(i/5)*13)+'" r="3.5" stroke="#888"/>').join(""):[20,36,54,70].map(x=>'<circle cx="'+x+'" cy="25" r="'+(x===36?8:5)+'"/>').join("");
      if(kind==="expand")return '<svg viewBox="0 0 90 80" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="76" height="26" rx="8" stroke="#777"/><text x="39" y="23" font-size="10" fill="currentColor" stroke="none" text-anchor="middle">Месяц</text><path d="m65 17 4 4 4-4 M49 54V28a5 5 0 0 1 10 0v17l10-3 9 8v10q-1 10-11 15H53L36 56q-5-7 1-9 5-1 12 7Z M48 14v-5 M59 13l4-5 M40 17l-5-3"/></svg>';
      return '<svg viewBox="0 0 90 90" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+circles+hand+arrows+'</svg>';
    };
    const instruction=(icon,copy)=>'<div class="st-guide-instruction">'+icon+'<p>'+esc(copy)+'</p></div>';
    const mixed=mark(120,5,guideFlags);mixed.timeline={moods:[{minute:480,value:1},{minute:660,value:2},{minute:780,value:3},{minute:900,value:4},{minute:1020,value:5}],hours:[{hour:8,value:1},{hour:11,value:2},{hour:13,value:3},{hour:15,value:4},{hour:17,value:5}]};
    mixed.orbitColors=Array.from({length:120},(_,n)=>window.SetkaObservationsV1.moodColorAt(mixed.timeline.moods,480+n/119*540,DAY_MOOD_COLORS,DAY_NEUTRAL));
    const guideDates=[mark(),mark(10,2,guideFlags),mark(45,4,guideFlags),mixed,mark(),mark(),mark()];
    const todayExample=new Date(),dateText=esc(todayExample.toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"})),monthText=esc(todayExample.toLocaleDateString("ru-RU",{month:"long"}));
    const first=new Date(todayExample.getFullYear(),todayExample.getMonth(),1),count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate(),offset=(first.getDay()+6)%7;
    const monthPreview='<div class="st-day-month"><span>‹</span><b>'+monthText+' '+todayExample.getFullYear()+'</b><span>›</span></div><div class="st-day-grid st-day-month-grid">'+["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(x=>'<span>'+x+'</span>').join("")+Array.from({length:offset},()=>'<span></span>').join("")+Array.from({length:count},(_,n)=>{const d=n+1,m=d===todayExample.getDate()?mixed:d<todayExample.getDate()&&d%3===0?mark(15,(d%5)+1,guideFlags):mark();return '<div class="st-guide-month-cell'+(d===todayExample.getDate()?' selected':'')+'">'+glyph(m)+'<span>'+d+'</span></div>'}).join("")+'</div>';
    agreedBlock("Календарь",preview('<div class="st-day-month"><span>'+dateText+'</span><span>'+monthText+' ⌄</span></div><div class="st-day-frame-preview" data-guide-perspective="1" style="--preview-frame:'+displayDayFrameColor()+'"></div>')+instruction(gesture("swipe"),"Листай календарь или нажми на нужную дату.")+'<p>Все записи и наблюдения выбранного дня отображаются ниже.</p><h4 class="st-guide-subtitle">Развёрнутый календарь</h4>'+preview(monthPreview)+instruction(gesture("expand"),"Нажми на название месяца, чтобы развернуть или свернуть календарь.")+instruction(gesture("month"),"Листай месяцы влево и вправо и выбирай нужный день."));
    const strip=body.querySelector("[data-guide-perspective]");
    function drawGuideCalendar(){const w=Math.max(1,strip.clientWidth/7);strip.innerHTML=guideDates.map((m,k)=>{const g=window.SetkaObservationsV1.dayCarouselGeometry(w,k-3),d=new Date(todayExample);d.setDate(d.getDate()+k-3);return '<div class="st-day-frame-preview-cell'+(k===3?' is-focus':'')+'" style="--sample-x:'+g.x+'px;--sample-hit:'+Math.max(22,g.diameter)+'px;--sample-diameter:'+g.diameter+'px;--sample-gap:'+((g.ring-g.diameter)/2)+'px;--sample-number:'+(14*g.dateScale)+'px"><small>'+esc(d.toLocaleDateString("ru-RU",{weekday:"short"}))+'</small><span class="st-day-guide-glyph">'+dayFootprintSvg(m,styleId,k===3?1080:k>3?0:1440,level)+'</span><span>'+d.getDate()+'</span></div>'}).join("")}
    const labeledSquish='<svg class="st-guide-clock-sample" viewBox="0 0 280 268" aria-hidden="true"><g transform="translate(30 24)">'+dayFootprintSvg(mixed,styleId,1080,level).replace('<svg viewBox="0 0 220 220"','<svg width="220" height="220" viewBox="0 0 220 220"')+'</g>'+[{x:140,y:14,t:"00:00"},{x:260,y:138,t:"06:00"},{x:140,y:260,t:"12:00"},{x:20,y:138,t:"18:00"}].map(v=>'<text x="'+v.x+'" y="'+v.y+'" fill="#999" font-size="10" text-anchor="middle">'+v.t+'</text>').join("")+'</svg>';
    const ringArt='<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#444" stroke-width="2"/><path d="M32 6 A26 26 0 0 1 58 32" fill="none" stroke="#eee" stroke-width="2"/><path d="M58 32 A26 26 0 0 1 32 58" fill="none" stroke="#ff9655" stroke-width="2"/><path d="M32 58 A26 26 0 0 1 6 32" fill="none" stroke="#4fd39a" stroke-width="2"/><path d="M32 32V17 M32 32l12 8" fill="none" stroke="#aaa" stroke-width="1.5" stroke-linecap="round"/></svg>';
    const dotsArt='<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#444"/>'+[0,1,2,3,4,5].map((v,i)=>{const t=(30+i*49)*Math.PI/180;return '<circle cx="'+(32+21*Math.sin(t))+'" cy="'+(32-21*Math.cos(t))+'" r="2.5" fill="'+(v===0?"#eee":dayMoodColor(v))+'"/>'}).join("")+'</svg>';
    const orbitSample={...mixed,minutes:30,orbitColors:mixed.orbitColors.slice(0,30)};
    const legendRow=(icon,title,copy)=>'<div class="st-day-guide-legend"><span class="st-guide-legend-art">'+icon+'</span><div><b>'+esc(title)+'</b><p>'+esc(copy)+'</p></div></div>';
    const growth=[0,1,10,30,60,90,120].map(n=>'<div class="st-day-guide-example">'+glyph(mark(n, n?5:null))+'<span>'+n+' мин</span></div>').join("");
    const sliders='<svg viewBox="0 0 24 24" fill="none" stroke="#bbb" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3 5h5m4 0h9M3 12h11m4 0h3M3 19h3m4 0h11M8 2v6M14 9v6M6 16v6"/></svg>';
    agreedBlock("Сквиш дня",'<p>У каждого дня свой уникальный узор, который создаётся из твоих отметок и времени, проведённого со сквишами.</p>'+preview(labeledSquish)+legendRow(ringArt,"Кольцо времени","Один оборот — 24 часа. Кольцо постепенно заполняется в течение суток, а его цвет отражает изменения твоего настроения. Белый цвет — настроение ещё не отмечено.")+legendRow(dotsArt,"Точки отметок","Показывают, в какие часы ты делаешь отметки. Несколько отметок за один час отображаются одной точкой. Цвет точки зависит от настроения.")+legendRow(dayFootprintSvg(orbitSample,styleId,1440,level,false,true),"Узор сквиша","Каждая минута со сквишами добавляет новый виток, сохраняя цвет твоего настроения в этот момент.")+'<h4 class="st-guide-subtitle">Как растёт сквиш дня</h4><div class="st-guide-growth">'+growth+'</div><p>Через 120 минут узор становится завершённым, но время со сквишами продолжает учитываться.</p>'+legendRow(sliders,"Твой стиль","В настройках можно выбрать форму узора, насыщенность цветовых акцентов и цвет кольца. Сегодня цвет следует последней отметке настроения, а после завершения дня определяется средним всех сохранённых оценок на шкале от красного до фиолетового."));
    agreedBlock("Начать сессию",'<div class="st-guide-play-only"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z"/></svg></i>Начать сессию</div><p>Запускает сессию со сквишем.</p>');
    const moodKey='<div class="st-guide-mood-key">'+[1,2,3,4,5].map((v,k)=>'<div style="--guide-mood:'+dayMoodColor(v)+'"><span class="st-guide-mood-orb"><span data-guide-face="'+v+'">'+face(v)+'</span></span><small>'+DAY_MOOD_NAMES[k]+'</small></div>').join("")+'</div>';
    const moodHistory='<b>Как ты себя сейчас чувствуешь?</b><div class="st-day-mood-chronology" style="justify-content:center;align-items:center;gap:8px">'+[3,4,5].map((v,k)=>'<div class="st-day-mood-cell"><span class="st-day-mood-emoji" data-guide-face="'+v+'" style="color:'+dayMoodColor(v)+(k===2?';width:54px;height:54px':'')+'">'+face(v)+'</span><time>'+["12:45","15:20","17:15"][k]+'</time></div>').join("")+'<span class="st-day-mood-plus">+</span></div>';
    const plusArt='<svg viewBox="0 0 64 64" fill="none" stroke="#bbb" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="32" cy="32" r="18"/><path d="M24 32h16 M32 24v16"/></svg>';
    agreedBlock("Эмодзи-сквиш",'<p>Выбирай эмодзи-сквиш, который отражает твоё настроение.</p>'+moodKey+'<p>У каждого настроения свой цвет, который отражается на сквише дня.</p>'+preview(moodHistory)+instruction(plusArt,"Отмечай настроение в течение дня столько раз, сколько хочется.")+'<p>Под каждым эмодзи-сквишем отображается время отметки. Листай отметки в обе стороны: центральный эмодзи-сквиш оживает, а остальные остаются неподвижными. В начале дня и через «+» доступны пять неподвижных серых эмодзи с подписями. Коснись любого, чтобы сразу записать настроение: он приобретёт цвет и оживёт в хронологии. Там под эмодзи остаётся только время. Последнюю ручную отметку можно отменить внутри выбора, открытого через «+».</p>');
    block("Мои состояния",'<div class="st-day-split-grid"><div class="st-day-split-row"><div class="st-day-split chosen">'+dayStateOrbit(arts[1],3)+'<span>Напряжение</span><span class="st-day-split-edit">6</span></div><div class="st-day-split">'+dayStateOrbit("M20 15a8 8 0 0 1-11-11 9 9 0 1 0 11 11",0)+'<span>Трудно заснуть</span><span class="st-day-split-edit">⊙</span></div></div></div><div>Напряжение · 6/10</div><div class="st-guide-slider"></div><div class="st-guide-scores"><span>Слабо</span><span>Очень сильно</span></div><div class="st-guide-filters"><span>Без оценки</span><span>Отметить</span><span>+ Своё состояние</span></div>','<p>Нажми на название состояния, чтобы отметить его; каждое повторное нажатие добавляет отдельное наблюдение. Каждая точка вокруг значка — одна отметка за день. После шести точки становятся плотнее. Маленькая кнопка справа открывает шкалу от 0 до 10. Можно указать силу ощущения или оставить отметку без оценки. Последнюю случайную отметку можно отменить. Через «+» настрой дашборд: крестик скрывает кнопку, а «+» рядом с названием в списке возвращает её. Отметки и история сохраняются. Нажми «−» или «Готово», чтобы завершить.</p>');
    const tags=DAY_TAGS.slice(0,6);
    block("Что было сегодня?",'<div class="st-day-tags">'+tags.map((t,k)=>'<span class="'+(k===0||k===2?'chosen':'')+'">'+dayStateOrbit(t[2],k===0?3:k===2?1:0)+esc(t[1])+'</span>').join("")+'</div><div class="st-guide-filters"><span>Отменить</span><span>+ Своё событие</span></div>','<p>Отмечай события дня: работу, прогулку, отдых, занятия и другие дела. Каждое касание записывает отдельное событие. Каждая точка вокруг значка — одна отметка за день; после шести точки уплотняются. Последнюю быструю отметку можно отменить. Через «+» настрой дашборд: крестик скрывает кнопку, а «+» рядом с названием в списке возвращает её. Отметки сохраняются. Нажми «−» или «Готово», чтобы завершить.</p>');
    block("Заметки",'<div class="st-guide-pill muted">+ Добавить заметку</div><div class="st-guide-input">Что хочется записать?</div><div class="st-guide-filters"><span>☺</span><span>◇</span><span>▣</span><span>♩</span></div><div class="st-guide-pill">Сохранить заметку</div>','<p>Открой поле заметки, запиши мысль или воспользуйся голосовым вводом, если он доступен. По желанию добавь настроение, состояние или событие. Сохранённые заметки появляются в этом дне и в общей истории заметок; повторно вводить их не нужно.</p>');
    block("Итоги дня",'<div class="st-day-counter">'+[["2","Сессии"],["18 мин","Со сквишами"],["5","Отметки"]].map(([v,t])=>'<div class="st-day-counter-cell"><b>'+v+'</b><span>'+t+'</span></div>').join("")+'</div>','<p>Счётчики показывают количество сессий, время игры со сквишами и количество отметок настроения, состояний и событий за выбранный день. Свободная игра входит во время, но не увеличивает число исследовательских сессий. В журнале и разрядах отдельная игровая активность показывается после одной полной минуты, а переключения сквишей объединяются.</p>');
    block("Пульс",'<div class="st-guide-pill muted">'+dayIcon(arts[4])+'Пульс · 78 → 68 BPM</div>','<p>Если в сессии записывался пульс с совместимого датчика, здесь может появиться переход к её подробностям. Нажми, чтобы посмотреть запись пульса и биосквиш. Без данных датчика этот элемент не отображается.</p>');
    const journalRows=[["17:15","mood","Настроение","Отлично"],["15:20","event","Прогулка","Событие"],["12:45","note","Заметка","Сегодня удалось отдохнуть"]];
    block("Журнал дня",journalRows.map(([time,kind,title,sub])=>'<div class="st-journal-entry"><time>'+time+'</time><span class="st-journal-icon">'+dayIcon(journalArt[kind])+'</span><div><b>'+title+'</b><p>'+sub+'</p></div></div>').join("")+'<div class="st-guide-pill muted">Открыть журнал дня</div><div class="st-guide-filters">'+["Всё","Настроение","Состояния","События","Сессии","Пульс","Заметки"].map(t=>'<span>'+t+'</span>').join("")+'</div>','<p>Здесь собираются записи дня из разных разделов. На главной карточке видны последние записи, а в полном журнале — вся история с временем. Фильтры помогают найти нужный тип записи. Доступные для удаления отметки можно убрать, после чего рисунок дня пересчитается.</p>');
    block("Что ты узнаёшь о себе",'<div class="st-guide-pill muted">Что ты узнаёшь о себе</div>','<p>После нескольких сессий появляется переход к личным наблюдениям. Там можно посмотреть повторяющиеся запросы, ощущения и использование сквишей.</p>');
    body.insertAdjacentHTML("beforeend",'<p>Необязательно отмечать всё. Это твой личный рисунок дня, а не оценка продуктивности.</p>');
    requestAnimationFrame(()=>{if(strip.isConnected){drawGuideCalendar();for(const el of body.querySelectorAll("[data-guide-face]"))paintNoteMood(el,Number(el.dataset.guideFace))}});
    sheet.append(head,body);overlay.append(sheet);document.body.append(overlay);
    const key=e=>{if(e.key==="Escape")close()};function close(){overlay.remove();document.removeEventListener("keydown",key);if(trigger?.isConnected)trigger.focus({preventScroll:true})}
    head.querySelector("button").onclick=close;overlay.onclick=e=>{if(e.target===overlay)close()};document.addEventListener("keydown",key);head.querySelector("button").focus({preventScroll:true});return;
    }
    let minutes=120;
    const flags=[true,true,true,true,true,true];
    section("Узор");
    const styles=document.createElement("div");styles.className="st-day-guide-styles";body.append(styles);
    for(const style of DAY_FOOTPRINT_STYLES){
      const button=document.createElement("button");button.type="button";button.className="st-day-guide-style";button.dataset.style=style.id;
      button.innerHTML='<span class="st-day-guide-glyph">'+dayFootprintSvg(mark(120,5,[true,true,true,true,true,true]),style.id)+'</span><span>'+esc(style.name)+'</span>';
      button.onclick=()=>{styleId=style.id;applySettings();paint()};styles.append(button);
    }
    const demo=document.createElement("div");demo.className="st-day-guide-demo";body.append(demo);
    const saturationLabel=document.createElement("label");saturationLabel.className="st-day-color-label";saturationLabel.textContent="Насыщенность цветов";
    const swatches=document.createElement("div");swatches.className="st-day-color-swatches";
    const saturation=document.createElement("input");saturation.type="range";saturation.className="st-day-guide-range";saturation.min="0";saturation.max="100";saturation.step="1";saturation.value=String(level);saturation.setAttribute("aria-label","Насыщенность цветовых акцентов");saturation.oninput=()=>{level=Number(saturation.value);applySettings();paint()};saturationLabel.append(swatches,saturation);
    const edges=document.createElement("div");edges.className="st-day-color-edges";edges.innerHTML="<span>Пастельные</span><span>Неоновые</span>";saturationLabel.append(edges);body.append(saturationLabel);
    const clockLabel=document.createElement("label");clockLabel.textContent="Время дня в примере";const clockRange=document.createElement("input");clockRange.type="range";clockRange.min="0";clockRange.max="1440";clockRange.step="15";clockRange.value="1080";clockRange.className="st-day-guide-range";clockRange.setAttribute("aria-label","Время дня в примере");clockRange.oninput=()=>paintClock();clockLabel.append(clockRange);body.append(clockLabel);
    const playLabel=document.createElement("label");playLabel.textContent="Время со сквишами в примере";const range=document.createElement("input");range.type="range";range.className="st-day-guide-range";range.min="0";range.max="120";range.step="1";range.value=String(minutes);range.setAttribute("aria-label","Минуты со сквишами в примере");range.oninput=()=>{minutes=Number(range.value);paint()};playLabel.append(range);body.append(playLabel);
    const presets=document.createElement("div");presets.className="st-day-guide-presets";body.append(presets);
    for(const n of [0,1,10,30,60,90,120]){const b=document.createElement("button");b.type="button";b.dataset.minutes=String(n);b.textContent=String(n);b.onclick=()=>{minutes=n;range.value=String(n);paint()};presets.append(b)}
    rule();
    section("Кольцо выбранного дня");
    const frameChoices=document.createElement("div");frameChoices.className="st-day-frame-choices";body.append(frameChoices);
    for(const choice of DAY_FRAME_COLORS){const b=document.createElement("button");b.type="button";b.dataset.frameColor=choice.color;b.innerHTML='<i style="border-color:'+displayDayFrameColor(choice.color,frameLevel,level)+'"></i><span>'+esc(choice.label)+'</span>';b.setAttribute("aria-label",choice.label);b.onclick=()=>{frameColor=choice.color;applySettings();paintFrame()};frameChoices.append(b)}
    const framePreview=document.createElement("div");framePreview.className="st-day-frame-preview";framePreview.setAttribute("aria-label","Предпросмотр семи дней календаря");body.append(framePreview);
    const frameLevelLabel=document.createElement("label");frameLevelLabel.className="st-day-color-label";frameLevelLabel.textContent="Насыщенность кольца";
    const frameRange=document.createElement("input");frameRange.type="range";frameRange.className="st-day-guide-range";frameRange.min="0";frameRange.max="100";frameRange.step="1";frameRange.value=String(frameLevel);frameRange.setAttribute("aria-label","Насыщенность кольца выбранного дня");frameRange.oninput=()=>{frameLevel=Number(frameRange.value);applySettings();paintFrame()};
    const frameEdges=document.createElement("div");frameEdges.className="st-day-color-edges";frameEdges.innerHTML="<span>Мягкая</span><span>Насыщенная</span>";frameLevelLabel.append(frameRange,frameEdges);body.append(frameLevelLabel);
    const savedStatus=document.createElement("div");savedStatus.className="st-day-guide-save-status";savedStatus.setAttribute("role","status");savedStatus.hidden=true;body.prepend(savedStatus);
    let settingsChanged=false,settingsSequence=0;
    planetSettings(body,()=>{settingsChanged=true});
    todayBackgroundSettings(body);
    function applySettings(){
      settingsChanged=true;const sequence=++settingsSequence,submitted={style:styleId,level,frame:frameColor,frameLevel};
      savedStyle=styleId;savedLevel=level;savedFrame=frameColor;savedFrameLevel=frameLevel;
      savedStatus.hidden=true;
      void saveDaySettings(submitted.style,submitted.level,submitted.frame,submitted.frameLevel).then(ok=>{
        if(sequence!==settingsSequence)return;savedStatus.hidden=ok;savedStatus.textContent=ok?"":"Настройки применены, но браузер не подтвердил сохранение. Они могут сброситься после перезагрузки.";
      });
    }
    const demoMoods=[{minute:360,value:1},{minute:540,value:2},{minute:720,value:3},{minute:900,value:4},{minute:1020,value:5}];
    const demoHours=[{hour:6,value:1},{hour:8,value:1},{hour:9,value:2},{hour:12,value:3},{hour:14,value:3},{hour:15,value:4},{hour:17,value:5},{hour:18,value:5},{hour:21,value:5}];
    const demoTimeline={moods:demoMoods,hours:demoHours};
    const exampleOrbits=Array.from({length:120},(_,i)=>window.SetkaObservationsV1.moodColorAt(demoMoods,360+i/119*660,DAY_MOOD_COLORS,"#ffffff"));
    let previewKey="",clockKey="";
    function paintClock(){
      const elapsed=Number(clockRange.value),label=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(elapsed%60).padStart(2,"0");
      const holder=demo.querySelector("[data-demo-clock-host]");if(!holder)return;
      const key=elapsed+":"+level;if(clockKey!==key){
        // Replace an entire independent clock SVG, never mutate the ornament SVG or its color.
        const m=mark(0,5,flags);m.timeline=demoTimeline;
        holder.innerHTML='<svg data-demo-clock-layer="1" viewBox="0 0 220 220" fill="none" aria-hidden="true"><g transform="translate(110 110)" class="st-day-clock-frame" data-elapsed="'+elapsed+'">'+dayClockArt(m,elapsed,level)+'</g></svg>';
        clockKey=key;
      }
      demo.querySelector("[data-demo-clock]").textContent=label;
    }
    function paintFrame(){
      const color=displayDayFrameColor(frameColor,frameLevel,level);body.style.setProperty("--preview-frame",color);
      for(const b of frameChoices.children){b.setAttribute("aria-pressed",String(b.dataset.frameColor===frameColor));b.querySelector("i").style.borderColor=displayDayFrameColor(b.dataset.frameColor,frameLevel,level)}
      if(!framePreview.children.length||framePreview.dataset.appearance!==styleId+":"+level){
        framePreview.dataset.appearance=styleId+":"+level;
        const samples=[{m:25,v:2},{m:65,v:4},{m:90,v:1},{m:120,v:5},{m:0,v:null},{m:0,v:null},{m:0,v:null}];
        const width=Math.max(1,(framePreview.clientWidth||body.clientWidth||315)/7);
        framePreview.innerHTML=samples.map((sample,i)=>{
          const g=window.SetkaObservationsV1.dayCarouselGeometry(width,i-3),m=mark(sample.m,sample.v,sample.v===null?empty:flags);
          if(i===3){m.timeline=demoTimeline;m.orbitColors=exampleOrbits}
          const date=new Date();date.setDate(date.getDate()+i-3);
          return '<div class="st-day-frame-preview-cell'+(i===3?' is-focus':'')+'" style="--sample-x:'+g.x+'px;--sample-hit:'+Math.max(22,g.diameter)+'px;--sample-diameter:'+g.diameter+'px;--sample-gap:'+((g.ring-g.diameter)/2)+'px;--sample-number:'+(14*g.dateScale)+'px"><small>'+esc(date.toLocaleDateString("ru-RU",{weekday:"short"}))+'</small><span class="st-day-guide-glyph">'+dayFootprintSvg(m,styleId,i===3?1080:i>3?0:1440,level)+'</span><span>'+date.getDate()+'</span></div>'
        }).join("");
      }
    }
    function paint(){
      const elapsed=Number(clockRange.value),m=mark(minutes,5,flags);
      m.timeline=demoTimeline;m.orbitColors=exampleOrbits.slice(0,minutes);
      const clockText=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(elapsed%60).padStart(2,"0");
      const key=styleId+":"+level+":"+minutes;
      if(previewKey!==key){
        const glyph=demo.querySelector(".st-day-guide-glyph");
        if(!glyph){demo.innerHTML='<span class="st-day-guide-glyph"><span data-demo-body-host></span><span data-demo-clock-host></span></span><output></output><small data-demo-clock></small>';clockKey=""}
        const bodyHost=demo.querySelector("[data-demo-body-host]");bodyHost.innerHTML=dayFootprintSvg(m,styleId,1440,level,true,true);
        demo.querySelector("output").textContent=minutes+" мин";previewKey=key;
      }
      paintClock();
      swatches.innerHTML=[1,2,3,4,5].map(v=>'<i style="background:'+dayMoodColor(v,level)+'"></i>').join("");
      if(lastPaintedStyle!==styleId+":"+level){for(const el of body.querySelectorAll("[data-guide-example]"))el.innerHTML=dayFootprintSvg(examples[Number(el.dataset.guideExample)],styleId,1440,level);for(const b of styles.children)b.querySelector(".st-day-guide-glyph").innerHTML=dayFootprintSvg(mark(120,5,flags),b.dataset.style,1440,level);lastPaintedStyle=styleId+":"+level}
      for(const b of styles.children){b.setAttribute("aria-pressed",String(b.dataset.style===styleId));b.setAttribute("aria-label",DAY_FOOTPRINT_STYLES.find(x=>x.id===b.dataset.style).name+(b.dataset.style===savedStyle?", сохранённый вид":""))}
      for(const b of presets.children)b.setAttribute("aria-pressed",String(Number(b.dataset.minutes)===minutes));
      paintFrame();
    }
    sheet.append(head,body);overlay.append(sheet);document.body.append(overlay);paint();
    const key=e=>{if(e.key==="Escape")close()};function close(){overlay.remove();document.removeEventListener("keydown",key);if(settingsChanged)dayRefresh();if(trigger?.isConnected)trigger.focus({preventScroll:true})}
    head.querySelector("button").onclick=close;overlay.onclick=e=>{if(e.target===overlay)close()};document.addEventListener("keydown",key);head.querySelector("button").focus({preventScroll:true});
  }
  function mountTodayInfo(){
    const layer=document.getElementById("st34Layer"),header=layer?.querySelector(".st-wrap > .st-top");
    if(!header||header.querySelector(".st-title")?.textContent?.trim()!=="Сегодня")return;
    header.classList.add("st-today-header");
    // Keep C.screen's original title and back action: the sheet owns this DOM.
    if(header.querySelector("#stTodayTools"))return;
    const tools=document.createElement("div");tools.id="stTodayTools";
    const info=document.createElement("button"),settings=document.createElement("button");
    for(const b of [settings,info]){b.type="button";b.className="st-today-tool";tools.append(b)}
    info.dataset.todayInfo="1";info.textContent="i";info.setAttribute("aria-label","Информация о вкладке Сегодня");
    settings.dataset.todaySettings="1";settings.setAttribute("aria-label","Настройки дня");settings.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h5m4 0h9M3 12h11m4 0h3M3 19h3m4 0h11M8 2v6M14 9v6M6 16v6"/></svg>';
    info.onclick=()=>showTodayInfo(info,false);settings.onclick=()=>showTodayInfo(settings,true);
    header.append(tools);
  }
  function showToday(refresh=false){
    dayScopePrompt?.resolve(null);
    dayZoom?.cleanup(false);stopPlanet();const dayAppearance=planetPrefs();
    clearInterval(dayClockTimer);dayClockTimer=0;
    C.setNav("today");const d=C.getData(),s=current(),now=new Date(),today=dayKey(now);
    if(!daySelected)daySelected=today;if(!dayMonth)dayMonth=new Date(now.getFullYear(),now.getMonth(),1);
    // A fresh visit after another tab selects the latest mood; explicit carousel choices
    // remain untouched during in-place refreshes.
    if(refresh!==true&&daySelected===today){dayPeriodView=null;dayMoodFocus=null;dayMoodDraft=null}
    const existing=refresh===true?document.querySelector("#st34Layer #stBody.st-day-page:not(.st-journal-page)"):null,b=existing||C.screen("Сегодня","","SETKA",C.showPatterns);const retainedNote=existing?.dataset.renderedDay===daySelected?existing?.querySelector(".st-day-note-panel"):null;if(existing)b.replaceChildren();b.classList.add("st-day-page");b.dataset.renderedDay=daySelected;mountTodayInfo();C.mountTodayPanoramaFlip?.(b);
    const footprintStyle=readDayFootprintStyle(),all=dayRows(d),r=all.get(daySelected)||{ex:[],sessions:[],notes:[],checks:[],marks:[],ms:0,played:false},isToday=daySelected===today,editingPast=daySelected<today&&dayEditDate===daySelected;applyDayMoodTheme(b,dayMoodScore(r,daySelected<today));applyTodayBackground(b,r);
    const calendar=document.createElement("section");calendar.className="st-day-calendar";calendar.style.setProperty("--calendar-frame",displayDayFrameColor());calendar.innerHTML='<div class="st-day-month"><span>'+esc(dayDate(daySelected).toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"}))+'</span><button type="button" class="st-day-toggle" aria-expanded="'+dayFull+'">'+esc(dayMonth.toLocaleDateString("ru-RU",{month:"long"}))+' '+(dayFull?"⌃":"⌄")+'</button></div>';b.append(calendar);
    const toggle=calendar.querySelector(".st-day-toggle");toggle.onclick=()=>{dayFull=!dayFull;const date=dayDate(daySelected);dayMonth=new Date(date.getFullYear(),date.getMonth(),1);dayRefresh()};
    function selectDate(k,closeMonth=false){if(k!==daySelected)dayEditDate=null;daySelected=k;const date=dayDate(k);dayMonth=new Date(date.getFullYear(),date.getMonth(),1);if(closeMonth)dayFull=false;dayStateEdit=null;dayScopePrompt?.resolve(null);dayMoodDraft=null;dayMoodFocus=null;dayPeriodView=null;dayStatePicker=false;dayTagPicker=false;dayRefresh()}
    const footprintCache=new Map();
    function footprint(k){if(!footprintCache.has(k)){const mark=dayFootprint(all.get(k),k<today);footprintCache.set(k,{...mark,svg:dayAppearance.active?"":dayFootprintSvg(mark,footprintStyle,dayElapsed(k))})}return footprintCache.get(k)}
    function dateButton(k,withWeekday=false){
      const date=dayDate(k),mark=footprint(k),btn=document.createElement("button");btn.type="button";btn.dataset.day=k;
      btn.style.setProperty("--date-accent",dayMoodColor(mark.mood));
      btn.className="st-day-date"+(mark.mood!==null?" has-date-mood":"")+(mark.active?" has-footprint":"")+(k===daySelected?" selected":"")+(k>today?" future":"")+(k===today?" actual-today":"");
      const names=["настроение","состояния","события","заметки","биосквиш","сессии"],summary=names.filter((_,i)=>mark.flags[i]);
      if(all.get(k)?.ms>0)summary.push("сквиши: "+(mark.minutes?mark.minutes+" мин":"менее минуты"));
      btn.setAttribute("aria-label",k+(k===today?", сегодня":"")+(summary.length?", "+summary.join(", "):", нет отметок"));btn.setAttribute("aria-pressed",String(k===daySelected));if(k===today)btn.setAttribute("aria-current","date");
      btn.innerHTML=(withWeekday?'<span class="st-day-weekday">'+["Вс","Пн","Вт","Ср","Чт","Пт","Сб"][date.getDay()]+'</span>':"")+'<span class="st-day-orbit-slot"><span class="st-day-orbit">'+mark.svg+'</span></span><span class="st-day-date-number">'+date.getDate()+'</span>';if(dayAppearance.active)planetDate(btn,dayAppearance,k,mark,d,all.get(k),k===daySelected);return btn
    }
    dayClockTimer=setInterval(()=>{
      if(!calendar.isConnected){clearInterval(dayClockTimer);dayClockTimer=0;return}
      const now=new Date(),actual=dayKey(now);
      if(actual!==today){if(daySelected===today){daySelected=actual;dayMonth=new Date(now.getFullYear(),now.getMonth(),1)}dayRefresh();return}
      for(const btn of calendar.querySelectorAll("button[data-day='"+actual+"']")){
        if(dayAppearance.active){if(btn!==planetPending?.btn)queueThumb(btn.querySelector('.st-day-orbit'),dayAppearance,actual,planetRows(d,all.get(actual)));continue}
        const frame=btn.querySelector(".st-day-clock-frame");if(!frame)continue;
        const elapsed=dayElapsed(actual,now);frame.innerHTML=dayClockArt(footprint(actual),elapsed);frame.dataset.elapsed=String(elapsed);
      }
      if(!dayAppearance.active&&dayZoom?.day===actual){const frame=dayZoom.svg.querySelector(".st-day-clock-frame");if(frame){const elapsed=dayElapsed(actual,now);frame.innerHTML=dayClockArt(footprint(actual),elapsed);frame.dataset.elapsed=String(elapsed)}}
      // Newly mounted carousel dates should start with the latest clock on their next paint.
      footprintCache.delete(actual);
    },15000);
    const reduced=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches===true;
    let animateTo=null;
    if(dayFull){
      const nav=document.createElement("div");nav.className="st-day-month-nav";nav.innerHTML='<button type="button" aria-label="Предыдущий месяц">‹</button><b>'+esc(dayMonth.toLocaleDateString("ru-RU",{month:"long",year:"numeric"}))+'</b><button type="button" aria-label="Следующий месяц">›</button>';calendar.append(nav);
      const viewport=document.createElement("div");viewport.className="st-day-month-viewport";viewport.tabIndex=0;viewport.setAttribute("aria-label","Месяцы. Листай влево и вправо");calendar.append(viewport);
      const lane=document.createElement("div");lane.className="st-day-month-lane";viewport.append(lane);
      for(const delta of [-1,0,1]){
        const month=new Date(dayMonth.getFullYear(),dayMonth.getMonth()+delta,1),panel=document.createElement("div");panel.className="st-day-month-panel";if(delta)panel.setAttribute("aria-hidden","true");lane.append(panel);
        const grid=document.createElement("div");grid.className="st-day-grid st-day-month-grid";panel.append(grid);
        for(const label of ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"]){const el=document.createElement("span");el.textContent=label;grid.append(el)}
        const first=(month.getDay()+6)%7,count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
        const weeks=Math.ceil((first+count)/7);grid.style.setProperty("--month-weeks",String(weeks));if(!delta)viewport.style.height=(20+weeks*48+weeks*3+4)+"px";
        for(let i=0;i<weeks*7;i++){const day=i-first+1;if(day<1||day>count){grid.append(document.createElement("span"));continue}const k=dayKey(new Date(month.getFullYear(),month.getMonth(),day)),btn=dateButton(k);if(delta)btn.tabIndex=-1;grid.append(btn)}
      }
      let drag=null,busy=false,suppress=false,timer=0;
      function paintMonth(pos,animate=false){lane.style.transition=animate&&!reduced()?"transform 280ms cubic-bezier(.22,.8,.25,1)":"none";lane.style.transform="translate3d("+(-100*(1+pos))+"%,0,0)"}
      function moveMonth(dir){if(busy)return;busy=true;paintMonth(dir,true);const done=()=>{clearTimeout(timer);lane.removeEventListener("transitionend",end);if(!viewport.isConnected)return;if(dir){dayMonth=new Date(dayMonth.getFullYear(),dayMonth.getMonth()+dir,1);dayRefresh()}else{busy=false;suppress=false}};const end=e=>{if(e.target===lane&&e.propertyName==="transform")done()};if(reduced()){done();return}lane.addEventListener("transitionend",end);timer=setTimeout(done,340)}
      const [prev,next]=nav.querySelectorAll("button");prev.onclick=()=>moveMonth(-1);next.onclick=()=>moveMonth(1);
      viewport.addEventListener("pointerdown",e=>{if(busy||e.button!==0||!e.isPrimary)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,lastX:e.clientX,lastT:e.timeStamp,v:0,pos:0,mode:null};suppress=false});
      viewport.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.mode&&Math.max(Math.abs(dx),Math.abs(dy))>7){drag.mode=Math.abs(dx)>Math.abs(dy)*1.15?"h":"v";if(drag.mode==="h"){suppress=true;try{viewport.setPointerCapture(e.pointerId)}catch(_){}}}if(drag.mode!=="h")return;if(e.cancelable)e.preventDefault();const dt=Math.max(1,e.timeStamp-drag.lastT);drag.v=.28*drag.v+.72*(e.clientX-drag.lastX)/dt;drag.lastX=e.clientX;drag.lastT=e.timeStamp;drag.pos=Math.max(-1,Math.min(1,-dx/Math.max(1,viewport.clientWidth)));paintMonth(drag.pos)});
      viewport.addEventListener("pointerup",e=>{if(!drag||drag.id!==e.pointerId)return;const g=drag;drag=null;if(g.mode!=="h")return;const v=e.timeStamp-g.lastT<100?g.v:0;moveMonth(Math.abs(g.pos)>.24?Math.sign(g.pos):Math.abs(v)>.35?-Math.sign(v):0)});
      viewport.addEventListener("pointercancel",()=>{const g=drag;drag=null;if(g?.mode==="h")moveMonth(0)});
      viewport.addEventListener("click",e=>{if(suppress||busy){e.preventDefault();return}const btn=e.target.closest?.("button[data-day]");if(btn){if(dayAppearance.active&&btn.dataset.day===daySelected)openPlanet(btn);else selectDate(btn.dataset.day)}});
      viewport.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();moveMonth(e.key==="ArrowLeft"?-1:1)}});
    }else{
      const track=document.createElement("div");track.className="st-day-calendar-track st-day-carousel";track.innerHTML='<span class="st-day-side-hint left" aria-hidden="true">‹</span><div class="st-day-carousel-viewport" role="group" tabindex="0" aria-label="Даты. Листай влево и вправо"></div><span class="st-day-side-hint right" aria-hidden="true">›</span>';calendar.append(track);
      const viewport=track.querySelector(".st-day-carousel-viewport"),lane=document.createElement("div"),ring=document.createElement("span");lane.className="st-day-carousel-lane";ring.className="st-day-carousel-center";ring.setAttribute("aria-hidden","true");ring.style.setProperty("--calendar-frame",displayDayFrameColor());viewport.append(lane,ring);
      const origin=daySelected,cell=()=>Math.max(1,viewport.clientWidth/7);let position=0,velocity=0,mode="idle",frame=0,lastFrame=0,drag=null,suppress=false,windowCenter=null;
      const nodes=new Map(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
      function paint(){
        const center=Math.round(position);
        if(center!==windowCenter){
          const wanted=new Set();for(let i=center-6;i<=center+6;i++){wanted.add(i);if(!nodes.has(i)){const btn=dateButton(offsetDay(origin,i),true);btn.dataset.offset=String(i);nodes.set(i,btn)}}
          for(const [i,btn] of nodes)if(!wanted.has(i)){btn.remove();nodes.delete(i)}
          for(let i=center-6;i<=center+6;i++)lane.append(nodes.get(i));windowCenter=center;
          const date=dayDate(offsetDay(origin,center));calendar.querySelector(".st-day-month>span").textContent=date.toLocaleDateString("ru-RU",{weekday:"long",day:"numeric",month:"long"});toggle.textContent=date.toLocaleDateString("ru-RU",{month:"long"})+" ⌄";
          for(const [i,btn] of nodes){btn.classList.toggle("center-focus",i===center);btn.tabIndex=i===center?0:-1}
        }
        const w=cell(),geometry=window.SetkaObservationsV1.dayCarouselGeometry,centerShape=geometry(w,0);
        track.style.setProperty("--calendar-dot","34px");track.style.setProperty("--calendar-focus",centerShape.ring+"px");track.style.setProperty("--calendar-slot",centerShape.slot+"px");track.style.setProperty("--calendar-half-slot",centerShape.slot/2+"px");
        for(const [i,btn] of nodes){
          const dist=i-position,g=geometry(w,dist);
          btn.style.setProperty("--day-x",g.x+"px");btn.style.setProperty("--day-hit-width",Math.max(22,g.diameter)+"px");// Keep both edge dates mounted and let the symmetric viewport clip their actual geometry.
          btn.style.setProperty("--day-visible","visible");
          btn.style.setProperty("--day-scale",String((g.diameter+(dayAppearance.active?g.emphasis*Math.max(0,centerShape.ring-centerShape.diameter-3):0))/34));
          btn.style.setProperty("--day-number-scale",String(g.dateScale));
          btn.style.setProperty("--day-emphasis",String(g.emphasis));btn.style.setProperty("--day-z",String(Math.round(g.emphasis*10)));
        }
        lane.style.transition="none";
      }
      function stop(){if(frame)cancelAnimationFrame(frame);frame=0;lastFrame=0;mode="idle";velocity=0}
      function commit(){const n=Math.round(position);stop();position=n;paint();if(n&&track.isConnected)selectDate(offsetDay(origin,n));else suppress=false}
      // Same exponential friction and snap constants as ALMA above the lotus.
      function tick(t){if(!track.isConnected){stop();return}const dt=Math.max(1,Math.min(34,t-(lastFrame||t)));lastFrame=t;
        if(mode==="inertia"){position+=velocity*dt;velocity*=Math.exp(-.0065*dt);if(Math.abs(velocity)<=.00072)mode="snap"}
        else if(mode==="snap"){const distance=Math.round(position)-position;position+=distance*(1-Math.exp(-dt*.028));if(Math.abs(distance)<.0018){commit();return}}
        else if(mode==="target"){const distance=target-position;position+=distance*(1-Math.exp(-dt*.028));if(Math.abs(distance)<.0018){position=target;commit();return}}
        else return;paint();frame=requestAnimationFrame(tick)
      }
      let target=0;
      function settle(v=0){stop();if(reduced()){commit();return}velocity=clamp(v,-.12,.12);mode=Math.abs(velocity)>=.0024?"inertia":"snap";frame=requestAnimationFrame(tick)}
      function go(n){stop();target=n;if(reduced()){position=n;commit();return}mode="target";suppress=true;frame=requestAnimationFrame(tick)}
      animateTo=k=>go(dayDistance(origin,k));
      paint();requestAnimationFrame(()=>{if(track.isConnected)paint()});
      viewport.addEventListener("pointerdown",e=>{if(e.button!==0||!e.isPrimary)return;stop();drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastT:e.timeStamp,v:0,mode:null};suppress=false});
      viewport.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.mode&&Math.max(Math.abs(dx),Math.abs(dy))>7){drag.mode=Math.abs(dx)>Math.abs(dy)*1.2?"h":"v";if(drag.mode==="h"){suppress=true;try{viewport.setPointerCapture(e.pointerId)}catch(_){}}}if(drag.mode!=="h")return;if(e.cancelable)e.preventDefault();const delta=e.clientX-drag.lastX,dt=Math.max(1,e.timeStamp-drag.lastT);position-=delta/cell();drag.v=.28*drag.v+.72*(-delta/cell()/dt);drag.lastX=e.clientX;drag.lastT=e.timeStamp;paint()});
      viewport.addEventListener("pointerup",e=>{if(!drag||drag.id!==e.pointerId)return;const g=drag;drag=null;if(g.mode==="h")settle(e.timeStamp-g.lastT<100?g.v:0);else if(g.mode==="v")settle(0)});
      viewport.addEventListener("pointercancel",()=>{drag=null;settle(0)});
      viewport.addEventListener("click",e=>{if(suppress||mode!=="idle"){e.preventDefault();return}const btn=e.target.closest?.("button[data-day]");if(!btn)return;if(btn.dataset.day===daySelected&&btn.classList.contains("center-focus")&&Math.abs(position)<.002){openDayZoom(btn,all.get(btn.dataset.day),footprint(btn.dataset.day));return}animateTo(btn.dataset.day)});
      viewport.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();go(Math.round(position)+(e.key==="ArrowLeft"?-1:1))}});
      viewport.addEventListener("wheel",e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();go(Math.round(position)+Math.sign(e.deltaX))},{passive:false});
    }
    const launch=document.createElement("div");launch.className="st-day-launch-host";b.append(launch);
    const returnToday=()=>{dayEditDate=null;if(animateTo&&Math.abs(dayDistance(daySelected,today))<=3)animateTo(today);else selectDate(today)};
    if(isToday){
      if(s?.phase==="feedback")dayButton(launch,"Продолжить оценку","Остался последний короткий шаг",()=>original.showToday(),"primary");
      else if(s?.phase==="done_feedback")dayButton(launch,"Посмотреть результат сессии","Твои ощущения до и после",()=>C.showFeedbackResult(),"primary");
      else if(s&&["measured","after_feedback"].includes(s.phase))dayButton(launch,"Вернуться в сессию",intentLabel(s.requestKey)+" · "+fmt(sessionDuration(s)),()=>C.hideLayer(),"primary");
      else dayButton(launch,"Начать сессию","",()=>C.preSurvey(),"primary");
    }else if(daySelected<today){
      const pair=document.createElement("div");pair.className="st-day-launch-pair";launch.append(pair);
      const back=document.createElement("button");back.type="button";back.setAttribute("aria-label","Вернуться к сегодня");back.innerHTML='<span class="st-day-launch-content">'+dayIcon("M4 12a8 8 0 1 1 2.4 5.7 M4 5v7h7")+'<span class="st-day-launch-label"><span>Вернуться</span><span>к сегодня</span></span></span>';back.onclick=returnToday;
      const edit=document.createElement("button");edit.type="button";edit.setAttribute("aria-label","Редактировать день");edit.innerHTML='<span class="st-day-launch-content">'+dayIcon("M4 20l4-.8L20 7l-4-4L4.8 15.8 4 20Z M13 6l5 5")+'<span class="st-day-launch-label"><span>Редактировать</span><span>день</span></span></span>';edit.setAttribute("aria-pressed",String(editingPast));
      edit.onclick=()=>{const pending=b.querySelector(".st-day-note-panel form")?.dataset.pendingNoteId;if(pending)return;dayEditDate=editingPast?null:daySelected;if(!editingPast){dayScopeModes.set(scopeKey(),"day");dayEditTimes.delete(scopeKey())}dayPeriodView=null;dayMoodFocus=null;dayMoodDraft=null;dayStateEdit=null;dayStatePicker=false;dayTagPicker=false;dayRefresh()};
      pair.append(back,edit);
    }else{
      const single=document.createElement("div");single.className="st-day-launch-pair st-day-launch-single";launch.append(single);
      const btn=document.createElement("button");btn.type="button";btn.setAttribute("aria-label","Показать за сегодня");btn.innerHTML='<span class="st-day-launch-content">'+dayIcon("M4 12a8 8 0 1 1 2.4 5.7 M4 5v7h7")+'<span class="st-day-launch-label"><span>Показать за сегодня</span></span></span>';btn.onclick=returnToday;single.append(btn);
    }
    const kind=daySelected<today?"pair":isToday?"today":"future",oldKind=dayLaunchKind;dayLaunchKind=kind;
    if((oldKind==="today"&&kind==="pair")||(oldKind==="pair"&&kind==="today"))animateDayLaunch(launch,kind==="pair");
    const moods=visibleDayMoods(r),lastMoodEvent=moods.at(-1),moodDay=daySelected;
    const latestId=lastMoodEvent?.id??null,currentEntry=moods.findLast(e=>scopeOf(e)===selectedDayScope()),currentId=currentEntry?.id==null?null:String(currentEntry.id);
    // An explicitly selected overview is independent of the focused face.
    const viewId=resolveDayPeriod(moods,moodDay,editingPast,dayPeriodView);
    const canWrite=editingPast?!viewId:isToday&&(!viewId||viewId===String(latestId)||viewId===currentId);
    // Adding a new mood belongs to the day, not the currently viewed mood group.
    const canAddMood=isToday||editingPast;
    function alignWriteView(scope){if(viewId)dayPeriodView={day:moodDay,id:null}}
    const periodStates=dayStateObservations(r).filter(x=>periodMatches(r,x,"state",viewId)),periodEvents=dayEventObservations(r).filter(x=>periodMatches(r,x,"event",viewId)),periodNotes=r.notes.filter(x=>periodMatches(r,x,"note",viewId));
    // This selector controls the date and time of all subsequent marks,
    // not just mood. Its position never depends on whether a face exists.
    if(editingPast){
      const scopeBar=document.createElement("div");scopeBar.className="st-day-scope-bar st-day-history-scope";scopeBar.setAttribute("role","group");scopeBar.setAttribute("aria-label","Временной охват отметок выбранного дня");
      const label=document.createElement("span");label.textContent="Отметки:";scopeBar.append(label);
      const clock=document.createElement("input");clock.type="time";clock.className="st-day-history-time";clock.required=true;clock.value=dayEditTimes.get(scopeKey())||"";clock.hidden=selectedDayScope()!=="moment";clock.setAttribute("aria-label","Время наблюдения выбранного дня");clock.oninput=()=>dayEditTimes.set(scopeKey(),clock.value);
      for(const [value,text] of [["day","За весь день"],["moment","Указать время"]]){
        const control=document.createElement("button");control.type="button";control.textContent=text;control.dataset.scope=value;control.setAttribute("aria-pressed",String(selectedDayScope()===value));
        control.onclick=()=>{dayScopeModes.set(scopeKey(),value);
          if(viewId){dayPeriodView={day:moodDay,id:null};dayRefresh();if(value==="moment")document.querySelector(".st-day-history-time")?.focus({preventScroll:true});return}
          for(const el of scopeBar.querySelectorAll("button"))el.setAttribute("aria-pressed",String(el.dataset.scope===value));clock.hidden=value!=="moment";if(!clock.hidden)clock.focus({preventScroll:true});
        };scopeBar.append(control)
      }
      scopeBar.append(clock);b.append(scopeBar);
    }
    const mood=daySection(b,isToday?"Как ты себя сейчас чувствуешь?":daySelected>today?"Настроение":"Как ты себя чувствовал?");
    mood.classList.add("st-day-mood-card");
    const row=document.createElement("div");row.className="st-day-mood-row"+(canAddMood?"":" readonly");mood.append(row);
    const faces=document.createElement("div");faces.className="st-day-moods st-day-mood-track";faces.setAttribute("aria-label","Отметки настроения за день");
    const names=DAY_MOOD_NAMES;
    let periodTimer=0,autoMoodScroll=false;
    function switchPeriod(id){if(!mood.isConnected||daySelected!==moodDay||id===viewId)return;const form=b.querySelector(".st-day-note-panel form");if(form?.dataset.pendingNoteId||form?.querySelector("textarea")?.value.trim()||b.querySelector(".st-day-note-slot[data-saving-note]"))return;dayPeriodView={day:moodDay,id};dayStateEdit=null;dayStatePicker=false;dayTagPicker=false;dayMoodDraft=null;dayRefresh()}
    function schedulePeriod(i){clearTimeout(periodTimer);periodTimer=setTimeout(()=>{periodTimer=0;if(!mood.isConnected)return;const e=moods[i];if(e)switchPeriod(String(e.id))},230)}
    const timeOf=e=>Number.isFinite(e.payload.localOffsetMinutes)?new Date(Date.parse(e.wallAt)+e.payload.localOffsetMinutes*60000).toISOString().slice(11,16):new Date(e.wallAt).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});
    const cells=[],buttons=[];
    const previous=dayMoodFocus?.day===moodDay?dayMoodFocus:null;
    const newMark=!!previous&&previous.lastId!==latestId&&moods.some(e=>e.id===previous.lastId)&&!!latestId;
    let focused=moods.findIndex(e=>String(e.id)===(newMark?String(previous.lastId):viewId||String(previous?.id)));
    if(focused<0)focused=moods.length-1;
    const firstMood=canAddMood&&!moods.length;
    let pickerVisible=canAddMood&&(firstMood||dayMoodDraft?.day===moodDay);
    // Continuous scale follows the actual scroll position, not a discrete selected class.
    function paintMoodPosition(position){
      cells.forEach((cell,i)=>{
        const delta=i-position,weight=Math.max(0,1-Math.abs(delta));
        const eased=weight*weight*(3-2*weight);
        cell.style.setProperty("--mood-scale",String((44+26*eased)/70));
      });
    }
    function activate(index){
      if(index<0||index>=moods.length)return;
      focused=index;const e=moods[index];
      dayMoodFocus={day:moodDay,id:e.id,lastId:latestId};
      buttons.forEach((btn,i)=>{btn.classList.toggle("chosen",i===index);btn.setAttribute("aria-pressed",String(i===index))});
      window.SETKA_MOOD_SQUISH?.update(faces,e.payload.value,{live:true,day:moodDay,activeId:e.id,freezePrevious:true});
    }
    const scrollToMood=(index,smooth=false)=>{
      if(index<0||index>=cells.length||!faces.isConnected)return;
      const x=index*cells[index].offsetWidth;
      faces.scrollTo({left:x,behavior:smooth&&!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches?"smooth":"instant"});
      if(!smooth||Math.abs(faces.scrollLeft-x)<1){paintMoodPosition(index);activate(index)}
    };
    let drag=null,blockClick=false;
    const add=canAddMood?document.createElement("button"):null;
    if(add){add.type="button";add.className="st-day-plus st-day-mood-add";add.textContent="+";add.setAttribute("aria-label","Добавить настроение")}
    for(const [i,e] of moods.entries()){
      const v=e.payload.value,cell=document.createElement("div");cell.className="st-day-mood-cell";
      const btn=document.createElement("button");btn.type="button";btn.dataset.value=String(v);btn.dataset.moodId=String(e.id);btn.style.setProperty("--mood-choice",dayMoodColor(v));btn.setAttribute("aria-label",names[v-1]+", "+timeOf(e));
      const native=document.createElement("span");native.className="st-day-native-face";native.textContent=face(v);btn.append(native);
      const time=document.createElement("time");time.dateTime=e.wallAt;time.textContent=scopeOf(e)==="day"?"За весь день":timeOf(e);const count=[...dayStateObservations(r).filter(x=>periodMatches(r,x,"state",String(e.id))),...dayEventObservations(r).filter(x=>periodMatches(r,x,"event",String(e.id))),...r.notes.filter(x=>periodMatches(r,x,"note",String(e.id)))].length;btn.setAttribute("aria-label",names[v-1]+", "+time.textContent+", отметок: "+count);cell.append(btn,time);if(count)cell.insertAdjacentHTML("beforeend",periodDots(count,dayMoodColor(v)));faces.append(cell);cells.push(cell);buttons.push(btn);
      btn.onclick=()=>{if(!blockClick){autoMoodScroll=false;scrollToMood(i,true);schedulePeriod(i)}};
      btn.onkeydown=ev=>{if(!["ArrowLeft","ArrowRight"].includes(ev.key))return;ev.preventDefault();const n=Math.max(0,Math.min(cells.length-1,i+(ev.key==="ArrowRight"?1:-1)));buttons[n].focus({preventScroll:true});scrollToMood(n,true);schedulePeriod(n)};
    }
    if(moods.length){
      if(add){const addCell=document.createElement("div");addCell.className="st-day-mood-add-cell";addCell.append(add);faces.append(addCell);faces.classList.add("has-add")}
      row.append(faces);scrollToMood(focused);
      faces.addEventListener("scroll",()=>{if(!faces.isConnected||!cells[0].offsetWidth)return;const position=Math.max(0,Math.min(moods.length-1,faces.scrollLeft/cells[0].offsetWidth));paintMoodPosition(position);const i=Math.round(position);if(i!==focused){activate(i);if(!autoMoodScroll)schedulePeriod(i)}else if(periodTimer&&!autoMoodScroll){schedulePeriod(i)}},{passive:true});
      faces.addEventListener("pointerdown",ev=>{if(ev.pointerType!=="mouse"||ev.button!==0)return;blockClick=false;drag={x:ev.clientX,left:faces.scrollLeft,id:ev.pointerId,moved:false}});
      faces.addEventListener("pointermove",ev=>{if(!drag||drag.id!==ev.pointerId)return;const dx=ev.clientX-drag.x;if(!drag.moved&&Math.abs(dx)<5)return;if(!drag.moved){drag.moved=true;blockClick=true;faces.classList.add("dragging");faces.setPointerCapture(ev.pointerId)}faces.scrollLeft=drag.left-dx;ev.preventDefault()});
      const endDrag=ev=>{if(!drag||drag.id!==ev.pointerId)return;const moved=drag.moved;drag=null;faces.classList.remove("dragging");if(moved){const n=Math.max(0,Math.min(moods.length-1,Math.round(faces.scrollLeft/cells[0].offsetWidth)));scrollToMood(n,true);schedulePeriod(n);setTimeout(()=>{blockClick=false},0)}};
      faces.addEventListener("pointerup",endDrag);faces.addEventListener("pointercancel",endDrag);faces.addEventListener("lostpointercapture",endDrag);faces.addEventListener("pointerleave",ev=>{if(drag&&!drag.moved)endDrag(ev)});
      if(newMark){autoMoodScroll=true;requestAnimationFrame(()=>requestAnimationFrame(()=>scrollToMood(moods.length-1,true)));setTimeout(()=>{autoMoodScroll=false},850)}
    }else{
      if(firstMood)row.remove();else{const empty=document.createElement("div");empty.className="st-day-mood-empty";empty.textContent="Настроение не отмечено";row.append(empty)}dayMoodFocus={day:moodDay,id:null,lastId:null};
    }
    if(moods.length){const bar=document.createElement("div");bar.className="st-day-period-bar";const back=document.createElement("button");back.type="button";back.className="st-day-all-periods";back.textContent="Показать за весь день";back.setAttribute("aria-pressed",String(!viewId));back.onclick=()=>{clearTimeout(periodTimer);periodTimer=0;if(viewId)switchPeriod(null);else if(moods[focused])switchPeriod(String(moods[focused].id))};bar.append(back);mood.append(bar)}
    if(canAddMood){
      const picker=document.createElement("div");picker.className="st-day-mood-picker"+(firstMood?" first-mood":"");picker.hidden=!pickerVisible;mood.append(picker);
      const choices=document.createElement("div");choices.className="st-day-moods";picker.append(choices);
      const actions=document.createElement("div");actions.className="st-day-mood-actions";picker.append(actions);
      const undo=document.createElement("button");undo.type="button";undo.className="st-day-chip";undo.textContent="Отменить последнюю отметку";actions.append(undo);
      const latestManual=moods.findLast(e=>!e.projection);
      undo.disabled=!latestManual;actions.hidden=!latestManual||firstMood;
      let saving=false;
      const paintPicker=()=>{
        pickerVisible=!picker.hidden;add.setAttribute("aria-expanded",String(pickerVisible));
        actions.hidden=!latestManual||!pickerVisible||firstMood;
        if(pickerVisible)for(const btn of choices.querySelectorAll("button[data-value]")){
          if(btn.querySelector("canvas"))continue;
          const canvas=window.SETKA_MOOD_SQUISH?.staticFace(Number(btn.dataset.value));
          if(canvas){canvas.className="st-day-squish-face";canvas.setAttribute("aria-hidden","true");btn.append(canvas);btn.querySelector(".st-day-native-face").hidden=true}
        }
      };
      const closePicker=()=>{dayMoodDraft=null;picker.hidden=!firstMood;paintPicker()};
      async function saveMood(value,btn){
        if(saving||daySelected!==moodDay)return;saving=true;
        const sourceRect=btn.getBoundingClientRect();
        const scope=await askDayScope(r,b);if(!scope||!mood.isConnected||daySelected!==moodDay){saving=false;return}const event=dayRecord("day_mood_v1",{value,confirmed:true,selected:true});
        if(!event){saving=false;return}
        if(isToday)dayPeriodView={day:moodDay,id:null};
        dayMoodDraft=null;
        btn.classList.add("chosen");picker.classList.add("committing");
        for(const choice of choices.querySelectorAll("button"))choice.disabled=true;
        if(firstMood){btn.dataset.moodId=String(event.id);window.SETKA_MOOD_SQUISH?.update(choices,value,{live:true,day:moodDay,activeId:event.id})}
        const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        if(!reduced)await new Promise(resolve=>setTimeout(resolve,180));
        if(daySelected===moodDay&&mood.isConnected){
          dayRefresh();
          if(firstMood&&!reduced){
            const target=document.querySelector(".st-day-mood-track button.chosen");
            if(target&&target.dataset.moodId===String(event.id)&&target.animate){
              const dst=target.getBoundingClientRect(),cell=target.closest(".st-day-mood-cell");
              if(dst.width>0&&sourceRect.width>0&&cell)cell.animate([{transform:"translate("+(sourceRect.left+sourceRect.width/2-dst.left-dst.width/2)+"px,"+(sourceRect.top+sourceRect.height/2-dst.top-dst.height/2)+"px) scale("+sourceRect.width/dst.width+")"},{transform:"translate(0,0) scale(1)"}],{duration:300,easing:"cubic-bezier(.2,.7,.2,1)"});
            }
          }
        }
        if(C.whenSaved&&!await C.whenSaved())C.inlineStatus(document.querySelector(".st-day-mood-card")||mood,"Не удалось подтвердить сохранение.","error");
      }
      for(const [v] of C.FACES.slice().sort((a,b)=>a[0]-b[0])){
        const cell=document.createElement("div");cell.className="st-day-mood-choice-cell";
        const btn=document.createElement("button");btn.type="button";btn.dataset.value=String(v);btn.style.setProperty("--mood-choice",dayMoodColor(v));btn.setAttribute("aria-label",names[v-1]);
        const native=document.createElement("span");native.className="st-day-native-face";native.textContent=face(v);btn.append(native);
        const label=document.createElement("span");label.className="st-day-mood-choice-label";label.textContent=names[v-1];label.setAttribute("aria-hidden","true");
        btn.onclick=()=>saveMood(v,btn);label.onclick=()=>{if(!btn.disabled)btn.click()};cell.append(btn,label);choices.append(cell)
      }
      add.onclick=()=>{if(blockClick||saving||firstMood)return;if(!picker.hidden){closePicker();return}dayMoodDraft={day:moodDay};picker.hidden=false;paintPicker()};
      undo.onclick=async()=>{if(saving||!pickerVisible||daySelected!==moodDay)return;const target=visibleDayMoods(dayRows(C.getData()).get(moodDay)).findLast(e=>!e.projection);if(!target)return;saving=true;dayMoodFocus=null;const saved=await deleteJournalItem({kind:"mood",ids:[target.id]},mood,moodDay);if(saved&&daySelected===moodDay){dayMoodDraft=visibleDayMoods(dayRows(C.getData()).get(moodDay)).length?{day:moodDay}:null;dayRefresh()}else saving=false};
      paintPicker();
    }
    const stateMap=activeDayStates(r,periodStates),states=canWrite?(d.symptoms||[]).filter(x=>(x.active!==false&&!x.dashboardHiddenV1)||(editingPast&&stateMap.has(x.id))):historicalDayStates(d.symptoms,stateMap),stateBox=daySection(b,"Мои состояния");stateBox.classList.add("st-day-state-card","st-observation-dashboard");
    function setStateDashboardVisibility(st,hidden){st.dashboardHiddenV1=hidden;st.updatedAt=new Date(Math.max(Date.now(),(Date.parse(st.updatedAt)||0)+1)).toISOString();C.save();window.dispatchEvent(new Event("setka:v34-sync-request"));dayRefresh()}
    function plus(box,open,toggle,label){const btn=document.createElement("button");btn.type="button";btn.className="st-day-plus st-dashboard-toggle";btn.innerHTML=dashboardActionIcon(open?"minus":"plus");btn.setAttribute("aria-label",open?"Закрыть редактирование":label);btn.setAttribute("aria-expanded",String(open));box.classList.toggle("st-day-dashboard-editing",open);btn.onclick=toggle;box.querySelector("h3").append(btn)}
    function chip(parent,label,onClick,cls=""){const btn=document.createElement("button");btn.type="button";btn.className="st-day-chip "+cls;btn.textContent=label;btn.onclick=onClick;parent.append(btn);return btn}
    if(canWrite&&isToday)plus(stateBox,dayStatePicker,()=>{dayStatePicker=!dayStatePicker;dayStateEdit=null;dayRefresh()},"Настроить состояния на дашборде");
    const stateGrid=document.createElement("div");stateGrid.className="st-day-split-grid";stateBox.append(stateGrid);
    async function writeState(st,selected,intensity){if(!canWrite||dayStatePicker)return;const scope=await askDayScope(r,b);if(!scope||daySelected!==moodDay||!stateBox.isConnected)return;alignWriteView(scope);dayRecord("day_state_v1",{symptomId:st.id,label:st.name,selected:true,intensity,action:"add",observation:true});dayStateEdit=null;dayRefresh()}
    mountQuickStateGrid(stateGrid,{states,stateMap,periodStates,canWrite,managing:dayStatePicker,openId:dayStateEdit,colorOf:x=>observationColor(r,x,"state"),onOpen:id=>{dayStateEdit=id;dayRefresh()},onMark:(st,intensity)=>writeState(st,true,intensity),onHide:st=>setStateDashboardVisibility(st,true),onEdit:st=>C.openStateCategoryEditor(stateBox,st,dayRefresh)});
    if(canWrite&&!dayStatePicker){const latest=dayStateObservations(r).findLast(x=>x.event?.payload?.observation===true);if(latest){const bar=document.createElement("div");bar.className="st-day-state-undo";const label=document.createElement("span");label.textContent="Последняя отметка: "+(latest.label||"Состояние");const undo=chip(bar,"Отменить",async()=>{undo.disabled=true;const saved=await deleteJournalItem({kind:"state",id:latest.symptomId,eventId:latest.id,label:latest.label},stateBox,moodDay);if(saved&&daySelected===moodDay)dayRefresh();else undo.disabled=false});bar.prepend(label);stateBox.append(bar)}}
    if(canWrite&&dayStatePicker){
      const picker=document.createElement("div");stateBox.append(picker);
      renderStateDashboardManager(picker,{states:(d.symptoms||[]).filter(x=>x.active!==false),presets:C.personalStatePresets||[],onRestore:st=>setStateDashboardVisibility(st,false),onEdit:st=>C.openStateCategoryEditor(stateBox,st,dayRefresh),onCreate:name=>C.openStateCategoryEditor(stateBox,null,dayRefresh,name),onDone:()=>{dayStatePicker=false;dayRefresh()}});
    }
    if(!states.length&&!dayStatePicker){const p=document.createElement("p");p.className="st-day-small";p.textContent=isToday?"Добавь то, за чем хочется наблюдать.":"Состояния не отмечены.";stateBox.append(p)}
    const tagBox=daySection(b,isToday?"Что было сегодня?":daySelected>today?"События дня":"Что было в этот день?",'<div class="st-day-tags st-unified-event-grid"></div>'),tagGrid=tagBox.querySelector(".st-day-tags");
    tagBox.classList.add("st-observation-dashboard");
    const observations=periodEvents,counts=new Map();
    const categories=eventCatalogRows(d),tags=new Map(categories.map(x=>[x.key,[x.key,x.label,x.path]]));
    const hidden=new Set(categories.filter(x=>x.dashboardHidden||x.hidden).map(x=>x.key));
    for(const e of observations){counts.set(e.key,(counts.get(e.key)||0)+1);if(!tags.has(e.key))tags.set(e.key,[e.key,e.label,entityIconPath("plus")])}
    if(canWrite&&isToday)plus(tagBox,dayTagPicker,()=>{dayTagPicker=!dayTagPicker;dayRefresh()},"Настроить события на дашборде");
    for(const [key,label,path] of tags.values()){
      const n=counts.get(key)||0;
      if(!showDayEventTile({key,hidden:hidden.has(key),count:n,canWrite}))continue;
      const colors=observations.filter(x=>x.key===key).map(x=>observationColor(r,x,"event"));
      const btn=document.createElement("button");btn.type="button";btn.disabled=!canWrite||dayTagPicker;paintEventTile(btn,{key,label,path},{selected:n>0,count:n,colors});
      btn.onclick=async()=>{if(!canWrite||dayTagPicker)return;const scope=await askDayScope(r,b);if(!scope||daySelected!==moodDay||!tagBox.isConnected)return;alignWriteView(scope);dayRecord("day_context_v1",{key,label,occurrenceId:C.id("dayevent"),quick:true,selected:true,observedAt:new Date().toISOString()});dayRefresh()};
      tagGrid.append(btn)
    }
    const unlisted=observations.filter(e=>!hidden.has(e.key)&&LEGACY_STATE_EVENT_KEYS.has(e.key));
    if(canWrite&&!dayTagPicker&&unlisted.length){const linked=document.createElement("p");linked.className="st-day-small";linked.textContent="Другие отмеченные события: "+[...new Set(unlisted.map(x=>x.label))].join(", ");tagBox.append(linked)}
    if(canWrite&&!dayTagPicker){const latest=dayEventObservations(r).findLast(e=>e.quick);if(latest){const bar=document.createElement("div");bar.className="st-day-state-undo";const label=document.createElement("span");label.textContent="Последняя отметка: "+latest.label;const undo=chip(bar,"Отменить",async()=>{undo.disabled=true;const saved=await deleteJournalItem({kind:"event",key:latest.key,label:latest.label,eventId:latest.id},tagBox,moodDay);if(saved&&daySelected===moodDay)dayRefresh();else undo.disabled=false});bar.prepend(label);tagBox.append(bar)}}
    if(!canWrite&&!observations.length){const p=document.createElement("p");p.className="st-day-small";p.textContent="События не отмечены.";tagBox.append(p)}
    if(canWrite&&dayTagPicker){tagGrid.hidden=true;eventCatalogManager(tagBox);}

    if(canWrite)mountTodayNoteEditor(b,retainedNote);
    const noteList=mountDayNoteCards(b,periodNotes,retainedNote?.querySelector("form")?.dataset.pendingNoteId,r);
    if(!canWrite&&!isToday){if(!moods.length)mood.hidden=true;if(!periodStates.length)stateBox.hidden=true;if(!periodEvents.length)tagBox.hidden=true}
    const timeText=r.ms===0?"0 мин":r.ms<60000?"<1 мин":Math.floor(r.ms/60000)+" мин";
    const stats=document.createElement("div");stats.className="st-day-counter";stats.setAttribute("aria-label","Счётчики выбранного дня");
    const count=journalItems(d,r).filter(x=>["state","mood","event"].includes(x.kind)).length;
    for(const [icon,value,label] of [["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M10 8l6 4-6 4z",r.sessions.filter(s=>!isFreeExploration(s)).length,"Сессии"],["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v6l4 2",timeText,"Со сквишами"],["M5 12l4 4 10-10",count,"Отметки"]]){const cell=document.createElement("div");cell.className="st-day-counter-cell";cell.innerHTML='<div>'+dayIcon(icon)+'<b>'+esc(String(value))+'</b></div><span>'+esc(label)+'</span>';stats.append(cell)}b.append(stats);
    const real=(C.pulse?.realHeartRates?.(d.physio?.samples)||[]),latestSession=r.sessions.slice().sort((a,b)=>Date.parse(b.startedAt)-Date.parse(a.startedAt)).find(x=>real.some(p=>p.sessionId===x.id));
    if(latestSession){const pp=real.filter(p=>p.sessionId===latestSession.id&&Number(p.value)>0).sort((a,b)=>Date.parse(a.observedAt)-Date.parse(b.observedAt));if(pp.length>=2)dayButton(b,"Пульс · "+Math.round(pp[0].value)+" → "+Math.round(pp.at(-1).value)+" BPM","Посмотреть сессию",()=>showSessionDetail(latestSession.id))}
    const timeline=daySection(b,"Журнал дня"),allItems=journalItems(d,r),items=viewId?allItems.filter(x=>x.periodId===viewId):allItems;
    const previewDay=daySelected;
    const removePreview=async(x,row)=>{if(!await C.inlineConfirm(row,{title:"Удалить запись?",body:x.deleteSpec.kind==="note"?"Заметка исчезнет из личной истории.":"Отметка будет снята, а отпечаток дня пересчитается.",accept:"Удалить"}))return;if(row.isConnected&&daySelected===previewDay&&await deleteJournalItem(x.deleteSpec,row,previewDay))dayRefresh()};
    for(const x of items.slice(0,3))renderJournalRow(timeline,x,canWrite?removePreview:null);
    if(!items.length){const p=document.createElement("p");p.className="st-day-small";p.textContent="Здесь будут появляться твои отметки, заметки и моменты со сквишами.";timeline.append(p)}
    dayButton(timeline,"Открыть журнал дня",allItems.length?allItems.length+" записей · вся история":"Все записи этого дня",()=>showDayJournal(true));
    if(usableSessions().length>=2)dayButton(b,"Что ты узнаёшь о себе","Твои наблюдения",showInsights);
    // Update only dependent regions on note save. Preserve the calendar lane,
    // scroll position and editor node; linked observations are refreshed below.
    b.refreshAfterDayNote=(id)=>{
      const fresh=dayRows(C.getData()).get(previewDay);if(!fresh||daySelected!==previewDay)return;
      const note=fresh.notes.find(n=>String(n.id)===String(id));if(!note)return;
      if(![...noteList.children].some(el=>el.dataset.noteId===String(id)))noteList.prepend(dayNoteCard(note));
      all.set(previewDay,fresh);footprintCache.delete(previewDay);
      const mark=footprint(previewDay);
      for(const btn of calendar.querySelectorAll("button[data-day]"))if(btn.dataset.day===previewDay){
        if(dayAppearance.active){
          if(btn===planetPending?.btn)stopPlanet();
          planetDate(btn,dayAppearance,previewDay,mark,C.getData(),fresh,btn.dataset.day===daySelected)
        }else btn.querySelector(".st-day-orbit").innerHTML=mark.svg;
        btn.classList.toggle("has-footprint",mark.active);btn.classList.toggle("has-date-mood",mark.mood!==null);btn.style.setProperty("--date-accent",dayMoodColor(mark.mood));
      }
      applyDayMoodTheme(b,dayMoodScore(fresh,previewDay<today));applyTodayBackground(b,fresh);
      const freshItems=journalItems(C.getData(),fresh),currentItems=viewId?freshItems.filter(x=>x.periodId===viewId):freshItems;
      const n=freshItems.filter(x=>["state","mood","event"].includes(x.kind)).length;
      const counter=stats.querySelectorAll(".st-day-counter-cell b")[2];if(counter)counter.textContent=String(n);
      timeline.replaceChildren();const title=document.createElement("h3");title.textContent="Журнал дня";timeline.append(title);
      for(const x of currentItems.slice(0,3))renderJournalRow(timeline,x,canWrite?removePreview:null);
      dayButton(timeline,"Открыть журнал дня",freshItems.length+" записей · вся история",()=>showDayJournal(true));
      // If a note carries additional marks, update the remaining projections
      // after the editor transition without losing the scroll anchor.
      const linked=note.noteMoodV1!=null||(note.stateCheckinIds||[]).length||(note.noteUnratedStatesV1||[]).length||(note.linkedEventsV1||[]).length;
      const outside=!!viewId&&!periodMatches(fresh,note,"note",viewId);if(outside)dayPeriodView={day:previewDay,id:null};
      if(linked||outside){b.dataset.noteLinkedRefresh="true"}else{
        const freshMoods=visibleDayMoods(fresh);
        for(const cell of faces.querySelectorAll(".st-day-mood-cell")){
          const button=cell.querySelector("button[data-mood-id]"),entry=freshMoods.find(e=>String(e.id)===button?.dataset.moodId);if(!entry)continue;
          const id=String(entry.id),count=dayStateObservations(fresh).filter(x=>periodMatches(fresh,x,"state",id)).length+dayEventObservations(fresh).filter(x=>periodMatches(fresh,x,"event",id)).length+fresh.notes.filter(x=>periodMatches(fresh,x,"note",id)).length;
          cell.querySelector(".st-day-mood-observation-dots")?.remove();if(count)cell.insertAdjacentHTML("beforeend",periodDots(count,dayMoodColor(entry.payload.value)));
          button.setAttribute("aria-label",DAY_MOOD_NAMES[entry.payload.value-1]+", "+(scopeOf(entry)==="day"?"За весь день":timeOf(entry))+", отметок: "+count);
        }
      }

    };
    if(isToday)window.SetkaAIBridgeV1?.mountArticles(b,{position:"append"});
  }

  function noteMood(n){const d=C.getData(),related=window.SetkaObservationsV1.primaryEventObservations(d).find(e=>e.noteId===n.id),check=(C.linkedNoteStates?.(n)||[]).map(x=>x.check).find(x=>[1,2,3,4,5].includes(x.linkedMoodV1));const v=Object.prototype.hasOwnProperty.call(n,"noteMoodV1")?n.noteMoodV1:related?.mood??check?.linkedMoodV1;return [1,2,3,4,5].includes(v)?v:null}
  function paintNoteMood(el,value){el.replaceChildren();if(value===null)return;const canvas=window.SETKA_MOOD_SQUISH?.staticFace?.(value);if(canvas)el.append(canvas);else el.textContent=face(value)}
  function noteMoodPicker(parent,get,onChoose){
    const root=document.createElement("div");root.className="st-note-mood-picker";root.hidden=true;parent.append(root);
    const draw=()=>{root.replaceChildren();for(let value=1;value<=5;value++){const b=document.createElement("button");b.type="button";b.className="st-note-mood";b.style.setProperty("--mood-choice",dayMoodColor(value));b.setAttribute("aria-label",face(value));b.setAttribute("aria-pressed",String(get()===value));contextMoodArt(b,get()===value?value:null);if(get()!==value){b.dataset.value=String(value);paintNoteMood(b,value);b.classList.add("st-context-mood-empty")}b.onclick=async()=>{const next=get()===value?null:value;for(const x of root.children)x.disabled=true;try{if(await onChoose(next)!==false)root.hidden=true}finally{for(const x of root.children)x.disabled=false;draw()}};root.append(b)}};
    return {root,toggle(){const open=root.hidden;if(open)closeContextPanels(parent,root);root.hidden=!open;if(open)draw()}}
  }
  function captureDayNoteContext(d,n){
    const key=observationDayOf(n),r=dayRows(d).get(key)||{marks:[],notes:[],checks:[],sessions:[],ex:[],ms:0};
    const mark=dayFootprint({...r,notes:[...r.notes,n]},key<dayKey(new Date())),events=new Map(dayEventObservations(r).map(e=>[e.key,e]));
    return {version:1,kind:"day",day:key,mood:mark.mood,footprint:{...mark,styleId:readDayFootprintStyle()},states:[...activeDayStates(r)].filter(([,x])=>x.selected).map(([id,x])=>({id,name:(d.symptoms||[]).find(s=>s.id===id)?.name||x.label||"Состояние",intensity:x.intensity??null})),events:[...events.values()].map(x=>({key:x.key,label:x.label}))}
  }
  function attachNoteMark(n,choice){return C.attachStateToNote?.(n,choice)}
  C.attachNoteMark=attachNoteMark;
  function explicitNoteStates(n){
    const d=C.getData(),out=new Map(),removed=new Set(d.events.filter(e=>e.type==="day_state_v1"&&e.payload?.replacesCheckId).map(e=>String(e.payload.replacesCheckId)));
    for(const x of C.noteUnratedCheckins({notes:[n],symptoms:d.symptoms,checkins:d.checkins}))if(!removed.has(String(x.id)))out.set(x.label.toLocaleLowerCase("ru-RU"),{stateId:x.symptomId,name:x.label,intensity:null,checkId:x.id});
    for(const {state,check} of C.linkedNoteStates?.(n)||[])if(!removed.has(String(check.id)))out.set(state.name.toLocaleLowerCase("ru-RU"),{stateId:state.id,name:state.name,intensity:check.intensity,checkId:check.id});
    return [...out.values()]
  }
  function changeNoteState(n,choice){
    const d=C.getData(),key=String(choice.name||"").toLocaleLowerCase("ru-RU"),previous=explicitNoteStates(n).find(x=>x.name.toLocaleLowerCase("ru-RU")===key),now=new Date(Math.max(Date.now(),(Date.parse(n.updatedAt)||0)+1)).toISOString();
    if(previous&&choice.remove){
      if(String(previous.checkId).startsWith("note-state:")){n.noteUnratedStatesV1=(n.noteUnratedStatesV1||[]).filter(x=>String(x.name).toLocaleLowerCase("ru-RU")!==key)}
      else {C.recordEvent("day_state_v1",{symptomId:previous.stateId,label:previous.name,day:observationDayOf(n),selected:false,replacesCheckId:previous.checkId,observation:true,action:"remove",observedAt:n.observedAt,localOffsetMinutes:n.localOffsetMinutes},false);n.stateCheckinIds=(n.stateCheckinIds||[]).filter(x=>x!==previous.checkId)}
      n.updatedAt=now;return true
    }
    if(choice.remove)return false;
    if(previous&&!String(previous.checkId).startsWith("note-state:")){const check=d.checkins.find(x=>x.id===previous.checkId);if(!check||["pre","post"].includes(check.phase))return false;check.intensity=choice.intensity??null;check.updatedAt=now;n.updatedAt=now;return true}
    if(previous&&choice.intensity==null)return true;
    if(previous)n.noteUnratedStatesV1=(n.noteUnratedStatesV1||[]).filter(x=>String(x.name).toLocaleLowerCase("ru-RU")!==key);
    return !!attachNoteMark(n,choice)
  }
  function renderSelectedStateMarks(parent,items,onOpen){
    parent.replaceChildren();for(const x of items){const b=document.createElement("button");b.type="button";b.className="st-context-selected-mark";b.innerHTML=dayIcon(C.personalStateArt?.(x.name)?.[1]||"M3 12h4l3-6 4 12 3-6h4");if(Number.isInteger(x.intensity)){const val=document.createElement("small");val.textContent=String(x.intensity);b.append(val)}b.setAttribute("aria-label",x.name+(x.intensity==null?"":" · "+x.intensity+"/10")+" — изменить интенсивность");b.title=x.name;b.onclick=()=>onOpen(x);parent.append(b)}
  }
  function noteMarks(n){
    const context=n.noteContextV1||{},states=new Map(),d=C.getData(),replaced=new Set((d.events||[]).filter(e=>e.type==="day_state_v1"&&e.payload?.replacesCheckId).map(e=>String(e.payload.replacesCheckId)));
    const liveUnrated=C.noteUnratedCheckins({notes:[n],symptoms:d.symptoms,checkins:d.checkins}).filter(x=>!replaced.has(String(x.id))).map(x=>({id:x.symptomId,name:x.label,intensity:null}));
    for(const x of liveUnrated)if(x?.name)states.set(x.name.toLowerCase(),x);
    for(const {state,check} of C.linkedNoteStates?.(n)||[])if(!replaced.has(String(check.id))||["pre","post"].includes(check.phase))states.set(state.name.toLowerCase(),{id:state.id,name:state.name,intensity:check.intensity});
    const linked=new Map(),ids=new Set((n.stateCheckinIds||[]).map(String));
    for(const e of window.SetkaObservationsV1.eventObservations(d)){
      if(e.source==="note"&&e.sourceId===n.id||e.source==="state"&&ids.has(String(e.sourceId))||e.noteId===n.id||e.source==="event"&&(e.stateCheckinIds||[]).some(id=>ids.has(String(id)))){
        linked.set(e.key,e);for(const x of stateRefs(e.stateCheckinIds,d))states.set(x.name.toLowerCase(),x)
      }
    }
    return {states:[...states.values()],events:[...linked.values()]}
  }
  C.getNoteContextMarks=n=>noteMarks(n);
  function renderNoteMarks(parent,n){return renderContextMarks(parent,{...noteMarks(n),cycleRecord:n})}
  function renderContextMarks(parent,{states=[],events=[],cycleRecord=null}){
    const groups=document.createElement("div");groups.className="st-note-mark-groups";const description=document.createElement("div");description.className="st-note-mark-description";description.hidden=true;description.setAttribute("role","status");
    function group(values,event){if(!values.length)return;const g=document.createElement("div");g.className="st-note-mark-group";groups.append(g);
      for(const x of values){const name=String(event?eventDisplay(x.key,x.label).label||"Событие":x.name),path=event?eventDisplay(x.key,x.label).path:(C.personalStateArt?.(name)?.[1]||"M3 12h4l3-6 4 12 3-6h4"),rated=!event&&Number.isInteger(x.intensity)&&x.intensity>=0&&x.intensity<=10;
        const btn=document.createElement("button");btn.type="button";btn.className="st-note-mark"+(event?" event":"");btn.setAttribute("aria-expanded","false");const label=name+(rated?" · "+x.intensity+"/10":"");btn.setAttribute("aria-label",label);if(event&&x.symbol){const symbol=document.createElement("span");symbol.textContent=String(x.symbol).slice(0,4);symbol.style.fontSize="20px";btn.append(symbol)}else btn.innerHTML=dayIcon(path);if(rated){const val=document.createElement("small");val.textContent=String(x.intensity);btn.append(val)}btn.onclick=()=>{const open=btn.getAttribute("aria-expanded")!=="true";for(const b of groups.querySelectorAll("button"))b.setAttribute("aria-expanded","false");btn.setAttribute("aria-expanded",String(open));description.hidden=!open;description.textContent=open?label:""};g.append(btn)
      }
    }
    group(states,false);group(events,true);const hasOtherMarks=groups.childElementCount>0;if(cycleRecord&&cycleRecord.noteContextV1?.kind!=="cycle")renderNoteLotusBadge(groups,cycleRecord,hasOtherMarks);if(groups.childElementCount)parent.append(groups,description);
  }
  function lotusSvg(lotus){const count=[1,3,5,7].includes(lotus.petals)?lotus.petals:1,color=["#ff435f","#4fd39a","#48a8ff","#c45cff"].includes(lotus.color)?lotus.color:"#eee",angles=count===1?[0]:count===3?[-27,27,0]:count===5?[-52,52,-27,27,0]:[-76,76,-52,52,-27,27,0];const petal="M190 27 C159 64 141 103 142 138 C143 172 166 200 190 200 C214 200 237 172 238 138 C239 103 221 64 190 27Z";return '<svg viewBox="0 0 380 230">'+angles.map(angle=>'<path d="'+petal+'" transform="rotate('+angle+' 190 200)" fill="#030107" stroke="'+color+'" stroke-width="1.65"/>').join("")+'<text x="190" y="130" text-anchor="middle" fill="#fff" font-size="37">'+esc(String(lotus.day||""))+'</text></svg>';}
  function validCycleLotus(ctx){const l=ctx?.lotus;return !!(l&&[1,3,5,7].includes(l.petals)&&["#ff435f","#4fd39a","#48a8ff","#c45cff"].includes(l.color)&&Number.isInteger(l.day)&&l.day>=1&&l.day<=400)}
  function cycleBadgeContext(row){
    const api=window.SETKA_ALMA_CYCLE_LINK_V1;if(!api||row?.noteContextV1?.kind==="cycle")return null;
    const stored=row?.cycleContextV1||row?.payload?.cycleContextV1||row?.event?.payload?.cycleContextV1;
    if(api.status?.().sharing===true&&validCycleLotus(stored))return {context:stored,estimated:false};
    const day=row?.observationDayV1||row?.payload?.day||row?.day||(Number.isFinite(Date.parse(row?.observedAt||row?.wallAt))?localDay(row.observedAt||row.wallAt,row.localOffsetMinutes??row.payload?.localOffsetMinutes):null);
    const local=api.previewLotus?.(day);return validCycleLotus(local)?{context:local,estimated:true}:null;
  }
  const miniLotusContours=Object.freeze({"1":"M0 0C-4.4 3.7 -7.2 7.4 -7.1 11.1C-7 14.8 -4.1 17.3 0 17.3C4.1 17.3 7 14.8 7.1 11.1C7.2 7.4 4.4 3.7 0 0Z","3":"M0 0C-1.246 1.487 -2.282 3.006 -3.069 4.519C-4.456 3.528 -6.069 2.645 -7.854 1.886C-8.936 6.590 -8.770 10.882 -7.092 13.955C-5.459 16.939 -2.138 18.390 0 17.3C2.138 18.390 5.459 16.939 7.092 13.955C8.770 10.882 8.936 6.590 7.854 1.886C6.069 2.645 4.456 3.528 3.069 4.519C2.282 3.006 1.246 1.487 0 0Z","5":"M0 0C-1.246 1.487 -2.282 3.006 -3.069 4.519C-4.456 3.528 -6.069 2.645 -7.854 1.886C-8.259 3.646 -8.489 5.349 -8.531 6.952C-10.112 6.686 -11.827 6.587 -13.633 6.649C-12.625 11.370 -10.660 15.189 -7.841 17.265C-5.100 19.280 -1.478 19.191 0 17.3C1.478 19.191 5.100 19.280 7.841 17.265C10.660 15.189 12.625 11.370 13.633 6.649C11.827 6.587 10.112 6.686 8.531 6.952C8.489 5.349 8.259 3.646 7.854 1.886C6.069 2.645 4.456 3.528 3.069 4.519C2.282 3.006 1.246 1.487 0 0Z","7":"M0 0C-1.246 1.487 -2.282 3.006 -3.069 4.519C-4.456 3.528 -6.069 2.645 -7.854 1.886C-8.259 3.646 -8.489 5.349 -8.531 6.952C-10.112 6.686 -11.827 6.587 -13.633 6.649C-13.270 8.350 -12.782 9.934 -12.176 11.362C-13.674 11.762 -15.222 12.353 -16.786 13.115C-13.946 17.018 -10.597 19.708 -7.177 20.458C-3.854 21.183 -0.581 19.629 0 17.3C0.581 19.629 3.854 21.183 7.177 20.458C10.597 19.708 13.946 17.018 16.786 13.115C15.222 12.353 13.674 11.762 12.176 11.362C12.782 9.934 13.270 8.350 13.633 6.649C11.827 6.587 10.112 6.686 8.531 6.952C8.489 5.349 8.259 3.646 7.854 1.886C6.069 2.645 4.456 3.528 3.069 4.519C2.282 3.006 1.246 1.487 0 0Z"});
  function miniLotusSvg(lotus){
    return '<svg viewBox="-18 -2 36 25" aria-hidden="true" fill="none"><path d="'+miniLotusContours[lotus.petals]+'" stroke="currentColor" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/><text x="0" y="13" text-anchor="middle" font-size="8.5" font-weight="450" fill="currentColor" stroke="none">'+String(lotus.day)+'</text></svg>';
  }
  // Render the same badge again when ALMA finishes loading, without rebuilding drafts or history.
  const cycleBadgeBindings=new Map();let cycleBadgeCleanup=0;
  function updateCycleBadge(badge,binding){
    const found=cycleBadgeContext(binding.record);badge.hidden=!found;
    binding.group.hidden=!binding.hasOtherMarks&&!found;
    if(!found){badge.replaceChildren();badge.removeAttribute("aria-label");badge.removeAttribute("title");return}
    const {context,estimated}=found,lotus=context.lotus;
    badge.style.setProperty("--lotus-color",lotus.color);
    badge.title="День цикла "+lotus.day+" · "+context.day+(estimated?" · расчёт по календарю":"");badge.setAttribute("aria-label",badge.title);
    badge.innerHTML=miniLotusSvg(lotus);
  }
  function refreshCycleBadges(){
    for(const [badge,binding] of cycleBadgeBindings){if(!badge.isConnected){cycleBadgeBindings.delete(badge);continue}updateCycleBadge(badge,binding)}
  }
  window.addEventListener("setka:cycle-context-changed",refreshCycleBadges);
  function renderNoteLotusBadge(parent,n,hasOtherMarks=false){
    const badge=document.createElement("span");badge.className="st-note-lotus-mini";badge.setAttribute("role","img");parent.append(badge);
    const binding={record:n,group:parent,hasOtherMarks};cycleBadgeBindings.set(badge,binding);updateCycleBadge(badge,binding);
    if(!cycleBadgeCleanup)cycleBadgeCleanup=requestAnimationFrame(()=>{cycleBadgeCleanup=0;for(const b of cycleBadgeBindings.keys())if(!b.isConnected)cycleBadgeBindings.delete(b)});
    return badge;
  }
  C.renderCycleBadge=(parent,record)=>renderContextMarks(parent,{cycleRecord:record});
  function renderNoteVisual(card,n,{compact=false}={}){
    const replay=window.__SETKA_NOTE_REPLAY_V34__?.replayOf(n);
    const ctxVisual=renderStoredNoteContext(card,n);
    if(!ctxVisual&&replay?.config&&!replay.unavailable){
      const open=document.createElement("button");open.type="button";open.className="st34-note-preview-button";open.setAttribute("aria-label","Открыть паттерн в момент заметки");
      const canvas=document.createElement("canvas");canvas.className="st34-note-preview";canvas.width=canvas.height=compact?192:480;open.appendChild(canvas);
      const mark=document.createElement("span");mark.className="st34-note-open-mark";mark.textContent="Открыть ↗";open.appendChild(mark);
      open.onclick=()=>openNoteMoment(n);card.appendChild(open);
      const label=document.createElement("div");label.className="st34-note-preview-label";label.textContent="ПАТТЕРН В МОМЕНТ ЗАМЕТКИ";card.appendChild(label);
      requestAnimationFrame(()=>{if(compact&&!canvas.isConnected)return;try{Setka.renderPreview?.(canvas,clone(replay.config),replay.frame,replay.pid)}catch(e){console.warn("SETKA note preview failed",e)}});
    }else if(!ctxVisual&&replay?.unavailable){const empty=document.createElement("div");empty.className="st34-note-no-preview";empty.textContent="Сохранённая версия сквиша недоступна.";card.append(empty)}
  }
  function appendNoteVisual(parent,n,{compact=false}={}){
    const slot=document.createElement("div");slot.className="st-note-visual-slot";
    renderNoteVisual(slot,n,{compact});if(slot.childElementCount)parent.append(slot);
  }
  function renderStoredNoteContext(card,n){
    const ctx=n.noteContextV1||{};
    if(ctx.kind==="day"&&ctx.footprint&&Array.isArray(ctx.footprint.flags)){const v=document.createElement("div");v.className="st-note-visual footprint";v.style.color=dayMoodColor(ctx.footprint.mood);v.innerHTML=dayFootprintSvg(ctx.footprint,ctx.footprint.styleId);card.append(v);return true}
    if(ctx.kind==="cycle"&&ctx.lotus){const v=document.createElement("div");v.className="st-note-visual lotus";v.innerHTML=lotusSvg(ctx.lotus);card.append(v);return true}
    if(["physio_connection","bio_demo"].includes(n.contextRef?.type)){const v=document.createElement("button");v.type="button";v.className="st-note-visual st34-note-preview-button";v.setAttribute("aria-label",n.contextRef.type==="bio_demo"?"Открыть демо биосквиш":"Открыть момент биосквиша");if(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(n.bioPreviewV1||"")&&n.bioPreviewV1.length<100000){const image=document.createElement("img");image.src=n.bioPreviewV1;image.alt=n.contextRef.type==="bio_demo"?"Демо":"Биосквиш";v.append(image)}else v.innerHTML=dayIcon("M3 12h4l3-6 4 12 3-6h4");if(n.contextRef.type==="bio_demo"){const demo=document.createElement("small");demo.textContent="Демо";v.append(demo)}v.onclick=()=>{showPulse();if(!C.pulse?.openMoment?.(n.contextRef)){const root=document.getElementById("stPulseReal");if(root)C.inlineStatus(root,"Связанная запись пока недоступна.","error")}};card.append(v);return true}
    return false
  }
  function chronologicalNotes(rows){
    const time=n=>{const value=Date.parse(n.observedAt||n.createdAt||"");return Number.isFinite(value)?value:-Infinity};
    return (Array.isArray(rows)?rows:[]).filter(n=>n&&typeof n==="object").map((n,i)=>({n,i})).sort((a,b)=>time(b.n)-time(a.n)||b.i-a.i).map(x=>x.n);
  }


  // Shared read-only archive controls; never persist or duplicate observations.
  const archiveViews=new Map();
  let archiveScale=1,archiveExpanded=null;
  try{const n=Number(localStorage.getItem("setka:notes-archive-scale"));if([1,2,4].includes(n))archiveScale=n}catch(_){}
  function archiveView(key){if(!archiveViews.has(key)){const today=dayKey(new Date());archiveViews.set(key,{calendar:false,day:today,month:today.slice(0,7)})}return archiveViews.get(key)}
  const archiveDate=x=>observationDayOf(x)||localDay(x.createdAt,x.localOffsetMinutes);
  function archiveMonthCells(month){const [y,m]=month.split("-").map(Number);return {lead:(new Date(y,m-1,1,12).getDay()+6)%7,days:Array.from({length:new Date(y,m,0,12).getDate()},(_,i)=>dayKey(new Date(y,m-1,i+1,12)))}}
  function archiveShiftMonth(v,delta){const [y,m]=v.month.split("-").map(Number);v.month=dayKey(new Date(y,m-1+delta,1,12)).slice(0,7);const days=archiveMonthCells(v.month).days;v.day=days[Math.min(days.length,Number(v.day.slice(-2)))-1]||days[0]}
  function archiveButton(label,html,fn){const b=document.createElement("button");b.type="button";b.className="st-archive-icon";b.setAttribute("aria-label",label);b.title=label;b.innerHTML=html;b.onclick=fn;return b}
  function scaleIcon(n){let cells="";if(n===1){for(let i=0;i<3;i++)cells+='<rect x="2" y="'+(3+7*i)+'" width="20" height="4" rx="1"/>'}else{const w=20/n;for(let i=0;i<n*n;i++)cells+='<rect x="'+(2+i%n*w)+'" y="'+(2+Math.floor(i/n)*w)+'" width="'+(w-2)+'" height="'+(w-2)+'" rx=".6"/>'}return '<svg viewBox="0 0 24 24" fill="currentColor">'+cells+'</svg>'}
  function notesHistoryBusy(){return !!(document.querySelector("#stNotesFeed .st34-note-edit,#stNotesFeed .st34-note-state-picker.open,#stNotesFeed .st-note-mood-picker:not([hidden])")||document.getElementById("st34NoteDeleteConfirm"))}
  function mountArchiveControls(parent,key,titleText,refresh){
    const v=archiveView(key),root=document.createElement("div"),head=document.createElement("div"),h=document.createElement("h3"),tools=document.createElement("div");
    head.className="st-archive-heading";tools.className="st-archive-controls";h.textContent=titleText;head.append(h,tools);root.append(head);parent.append(root);
    const change=fn=>{if(key==="notes"&&notesHistoryBusy())return;fn();if(key==="notes")archiveExpanded=null;refresh()};
    let scale=null;if(key==="notes"){scale=archiveButton("Вид заметок",scaleIcon(archiveScale),()=>change(()=>{archiveScale=archiveScale===1?2:archiveScale===2?4:1;try{localStorage.setItem("setka:notes-archive-scale",String(archiveScale))}catch(_){}}));tools.append(scale)}
    const cal=archiveButton("Календарь",dayIcon("M5 5h14v14H5z M8 3v4 M16 3v4 M5 10h14"),()=>change(()=>{v.calendar=!v.calendar}));tools.append(cal);
    const panel=document.createElement("div");panel.className="st-archive-calendar";root.append(panel);
    let touch=null;panel.addEventListener("touchstart",e=>{const t=e.touches[0];touch=t?{x:t.clientX,y:t.clientY}:null},{passive:true});panel.addEventListener("touchcancel",()=>{touch=null});panel.addEventListener("touchend",e=>{const a=touch,t=e.changedTouches[0];touch=null;if(!a||!t)return;const dx=t.clientX-a.x,dy=t.clientY-a.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)change(()=>archiveShiftMonth(v,dx<0?1:-1))},{passive:true});
    root.render=(rows,colorOf=()=>"#aaa")=>{
      if(scale){scale.innerHTML=scaleIcon(archiveScale);scale.setAttribute("aria-label","Вид заметок: "+(archiveScale===1?"лента":archiveScale+" в ряд")+". Переключить");scale.title=scale.getAttribute("aria-label")}
      cal.setAttribute("aria-pressed",String(v.calendar));cal.setAttribute("aria-label",v.calendar?"Закрыть календарь":"Открыть календарь");panel.hidden=!v.calendar;if(!v.calendar)return rows;
      panel.replaceChildren();const month=document.createElement("div");month.className="st-archive-month";const title=document.createElement("b");title.textContent=dayDate(v.month+"-01").toLocaleDateString("ru-RU",{month:"long",year:"numeric"});month.append(archiveButton("Предыдущий месяц","‹",()=>change(()=>archiveShiftMonth(v,-1))),title,archiveButton("Следующий месяц","›",()=>change(()=>archiveShiftMonth(v,1))));panel.append(month);
      const grid=document.createElement("div");grid.className="st-archive-days";for(const name of ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"]){const w=document.createElement("span");w.className="st-archive-weekday";w.textContent=name;grid.append(w)}
      const {lead,days}=archiveMonthCells(v.month),byDay=new Map();for(const row of rows){const d=archiveDate(row);if(!d?.startsWith(v.month+"-"))continue;if(!byDay.has(d))byDay.set(d,[]);byDay.get(d).push(row)}
      for(let i=0;i<lead;i++)grid.append(document.createElement("span"));
      const today=dayKey(new Date());for(const d of days){const hits=byDay.get(d)||[],b=document.createElement("button");b.type="button";b.className="st-archive-date"+(hits.length?" has-marks":"");b.setAttribute("aria-pressed",String(d===v.day));if(d===today)b.setAttribute("aria-current","date");b.setAttribute("aria-label",dayDate(d).toLocaleDateString("ru-RU")+", записей: "+hits.length);const n=document.createElement("span");n.textContent=String(Number(d.slice(-2)));const dots=document.createElement("span");dots.className="st-archive-dots";for(const x of hits.slice(0,4)){const i=document.createElement("i");i.style.background=colorOf(x)||"#aaa";dots.append(i)}if(hits.length>4){const extra=document.createElement("small");extra.textContent="+"+(hits.length-4);dots.append(extra)}b.append(n,dots);b.onclick=()=>change(()=>{v.day=d});grid.append(b)}panel.append(grid);
      const footer=document.createElement("div");footer.className="st-archive-selected";const selected=document.createElement("b");selected.textContent=dayDate(v.day).toLocaleDateString("ru-RU",{day:"numeric",month:"long"})+" · "+(byDay.get(v.day)?.length||0);const now=archiveButton("Сегодня","Сегодня",()=>change(()=>{v.day=today;v.month=today.slice(0,7)}));now.classList.add("st-archive-today");footer.append(selected,now);panel.append(footer);return byDay.get(v.day)||[];
    };return root;
  }
  C.mountArchiveControls=mountArchiveControls;C.archiveView=archiveView;C.archiveStateColor=x=>{const ctx=stateHistoryContext(x);return ctx.displayMood==null?"#aaa":ctx.color};
  function archiveNoteMood(n){return noteMood(n)??observationPeriod(dayRows(C.getData()).get(archiveDate(n)),n,"note",false)?.payload.value??null}
  function archiveNoteColor(n){const mood=archiveNoteMood(n);return mood==null?"#aaa":dayMoodColor(mood)}
  function renderArchiveNoteTile(parent,n){
    const card=document.createElement("article");card.className="st-archive-note-tile";card.dataset.noteId=String(n.id);const mood=archiveNoteMood(n);applyObservationCardTheme(card,mood);
    const open=document.createElement("button");open.type="button";open.className="st-archive-open";open.setAttribute("aria-label","Открыть заметку: "+String(n.text||"").slice(0,100));const meta=document.createElement("div");meta.className="st-archive-note-meta";if(mood!==null){const face=document.createElement("span");face.className="st-note-mood";contextMoodArt(face,mood,false);meta.append(face)}const time=document.createElement("time"),day=archiveDate(n);time.textContent=day?dayDate(day).toLocaleDateString("ru-RU",{day:"numeric",month:"short"}):"";meta.append(time);const text=document.createElement("span");text.className="st-archive-note-excerpt";text.textContent=n.text||"";open.append(meta,text);open.onclick=()=>{if(notesHistoryBusy())return;archiveExpanded=String(n.id);refreshNotesFeed();document.querySelector("#stNotesFeed .st-archive-expanded")?.scrollIntoView({block:"nearest"})};card.append(open);
    const footer=document.createElement("div");footer.className="st-archive-note-footer";
    const marks=document.createElement("div");marks.className="st-archive-note-marks";renderNoteMarks(marks,n);if(marks.childElementCount)footer.append(marks);
    appendNoteVisual(footer,n,{compact:true});if(footer.childElementCount)card.append(footer);
    parent.append(card);
  }

  // Refresh just the timeline, never the editor or its in-flight save.
  function refreshNotesFeed(){
    const list=document.querySelector("#st34Layer #stNotesFeed");if(!list||list.querySelector(".st34-note-edit,.st34-note-state-picker.open,.st-note-mood-picker:not([hidden])")||document.getElementById("st34NoteDeleteConfirm"))return;
    const phase=window.__SETKA_PRIVATE_CORPUS_V40__?.status?.()?.loadState;
    const pending=list.closest("#stBody")?.querySelector(".st-note-editor")?.dataset.pendingNoteId;
    const all=chronologicalNotes(C.getData().notes).filter(n=>String(n.id)!==pending),notes=list.archiveControls?.render(all,archiveNoteColor)||all;
    list.dataset.columns=String(archiveScale);list.style.setProperty("--archive-cols",String(archiveScale));list.replaceChildren();
    if(phase==="loading"||phase==="error"){
      const message=document.createElement("div");message.className="st-empty st-account-archive-message";
      message.textContent=phase==="loading"?"Загружаем твои заметки из аккаунта SETKA…":"Не удалось загрузить архив аккаунта. Сохранённые данные не удалены.";
      list.appendChild(message);
      if(phase==="error"){const retry=document.createElement("button");retry.type="button";retry.className="st-secondary";retry.textContent="Повторить загрузку";retry.onclick=()=>window.__SETKA_PRIVATE_CORPUS_V40__?.ensureHydrated?.();list.appendChild(retry)}
    }
    if(!notes.length){if(phase!=="loading"&&phase!=="error"){const empty=document.createElement("div");empty.className="st-empty";empty.textContent=archiveView("notes").calendar?"За этот день нет заметок.":"Здесь появятся твои сохранённые заметки.";list.append(empty)}return}
    if(archiveScale===1){for(const n of notes)renderNoteCard(list,n);return}
    for(const n of notes){if(String(n.id)!==archiveExpanded){renderArchiveNoteTile(list,n);continue}const detail=document.createElement("div");detail.className="st-archive-expanded";const close=document.createElement("button");close.type="button";close.className="st-secondary";close.textContent="Свернуть заметку";close.onclick=()=>{if(notesHistoryBusy())return;archiveExpanded=null;refreshNotesFeed()};detail.append(close);list.append(detail);renderNoteCard(detail,n)}
  }

  // Both Notes and Today mount this exact editor and use the same note record/save path.
  function mountNoteEditor(parent,{onSaved=()=>{},id="stPlainNoteText",allowStates=true,origin="plain",getContext=null}={}){
    const form=document.createElement("form");form.className="st-note-editor st-note-editor-inline";
    form.innerHTML='<label for="stPlainNoteText">Новая заметка</label><textarea id="stPlainNoteText" class="st-textarea" placeholder="Что хочется записать?" required maxlength="5000"></textarea><div class="st-row"><button type="submit" class="st-primary">Сохранить заметку</button></div>';
    form.querySelector("label").htmlFor=id;form.querySelector("textarea").id=id;if(origin==="day"){form.querySelector("label").remove();form.querySelector("textarea").setAttribute("aria-label","Что хочется записать?")}
    parent.appendChild(form);let note=null;
    const field=form.querySelector("textarea"),submit=form.querySelector('[type="submit"]');
    const dictation=window.SetkaNoteDictationV1?.attach(field,submit);
    form.stopDictation=()=>dictation?.stop(true);
    const draftStates=new Map(),draftChips=document.createElement("div");draftChips.className="st-context-selected-marks";let stateControl=null;
    const drawDraft=()=>{renderSelectedStateMarks(draftChips,[...draftStates.values()],x=>stateControl?.openState?.(x.name));stateControl?.refreshSelection?.()};
    const actions=form.querySelector(".st-row"),tools=document.createElement("div");tools.className="st-note-context-tools";form.insertBefore(tools,actions);let draftMood=null;let moodControl=null;let draftEvents=[];let eventPicker=null;if(allowStates)moodControl=C.mountLinkedMoodPicker(tools,()=>draftMood,value=>{if(note)return false;draftMood=value;return true});
    if(allowStates){
      stateControl=C.noteStatePicker?.(tools,choice=>{if(note)return false;const key=choice.name.toLowerCase();if(choice.remove)draftStates.delete(key);else draftStates.set(key,choice);drawDraft();return true},()=>[...draftStates.values()].map(x=>x.name),{allowUnrated:true,getSelected:()=>[...draftStates.values()]});
      tools.append(draftChips);
    }
    if(allowStates){eventPicker=mountLinkedEventPicker(tools,()=>draftEvents,items=>{if(note)return false;draftEvents=items;return true})}
    // No autofocus on opening: the full feed remains visible, keyboard only on tap.
    form.onsubmit=async e=>{
      e.preventDefault();const text=field.value.trim();if(!text){C.inlineStatus(form,"Напиши текст заметки.");return}
      submit.disabled=true;
      const d=C.getData();
      if(!note){const scope=origin==="day"?await askDayScope(dayRows(d).get(daySelected),document.querySelector("#st34Layer #stBody")):"moment";if(!scope||!form.isConnected){submit.disabled=false;return}const now=new Date().toISOString(),fields=origin==="day"?selectedObservationFields():{observedAt:now,timeScopeV1:"moment"};if(!fields){submit.disabled=false;return}note=C.createNoteRecord({text,...fields,updatedAt:now,noteOriginV1:origin,sessionId:origin==="day"&&(daySelected!==dayKey(new Date())||scope==="day")?null:C.getActiveSession()?.id||null});if(origin==="day")note.noteContextV1=captureDayNoteContext(d,note);else if(getContext)note.noteContextV1=getContext();if(allowStates&&draftMood!==null){note.noteMoodV1=draftMood;note.noteMoodAtV1=note.observedAt;note.noteMoodOffsetV1=note.localOffsetMinutes;}}
      else{note.text=text;note.updatedAt=new Date().toISOString()}
      if(!C.storeNoteRecord(note)){C.inlineStatus(form,"Заметка была изменена или удалена в другом окне.","error");submit.disabled=false;return}
      if(allowStates){for(const choice of draftStates.values())attachNoteMark(note,choice);if(draftEvents.length||note.linkedEventsV1)applyLinkedEvents(note,draftEvents)}
      form.dataset.pendingNoteId=String(note.id);
      C.save();C.inlineStatus(form,"Сохраняем заметку…");
      const saved=C.whenSaved?await C.whenSaved():true;window.dispatchEvent(new CustomEvent("setka:v34-sync-request"));
      if(saved){
        const id=note.id;note=null;delete form.dataset.pendingNoteId;draftStates.clear();drawDraft();draftMood=null;draftEvents=[];eventPicker?.update();moodControl?.update();closeContextPanels(tools);if(origin!=="day"){field.value="";field.blur()}
        C.recordEvent("note_create",{noteId:id,noteType:"text",patternId:null,state:null},false);
        C.inlineStatus(form,"Заметка сохранена.");
        if(form.isConnected)onSaved(id);
      }else C.inlineStatus(form,"Пока не удалось сохранить заметку на устройстве. Текст остаётся здесь; попробуй сохранить ещё раз.","error");
      submit.disabled=false;
    };
    return form;
  }
  function dayNoteCard(n,row=dayRows(C.getData()).get(observationDayOf(n))){
    const card=document.createElement("article");card.className="st-day-note-saved";card.dataset.noteId=String(n.id);card.style.setProperty("--observation-accent",observationColor(row,n,"note"));const time=document.createElement("time");time.dateTime=n.observedAt||"";const date=dayDate(observationDayOf(n));time.textContent=date.toLocaleDateString("ru-RU",{day:"numeric",month:"long"})+" · "+(scopeOf(n)==="day"?(n.aiTimePrecisionV1==="date"?"Без времени":"За весь день"):new Date(n.observedAt).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}));const p=document.createElement("p");p.textContent=n.text||(n.noteType==="voice"?"Голосовая запись":"");card.append(time,p);renderNoteMarks(card,n);if(n.aiOriginV1?.kind==="personal_ai")time.append(aiNoteBadge(n.aiOriginV1.author));
    if(dayEditDate===observationDayOf(n)&&daySelected===dayEditDate){
      const edit=document.createElement("button");edit.type="button";edit.className="st-day-past-note-edit";edit.innerHTML=dayIcon("M4 20l4-.8L20 7l-4-4L4.8 15.8 4 20Z M13 6l5 5");edit.setAttribute("aria-label","Редактировать заметку");
      edit.onclick=()=>{const x=C.getData().notes.find(v=>String(v.id)===String(n.id));if(!x||x.publicPublished||["pending","published"].includes(x.publicModerationStatus)){C.inlineStatus(card,"Опубликованную заметку сначала нужно снять с публикации.","error");return}if(card.querySelector("textarea"))return;
        const field=document.createElement("textarea");field.className="st-textarea st-day-past-note-edit-field";field.value=x.text||"";field.maxLength=5000;field.setAttribute("aria-label","Текст заметки");p.replaceWith(field);field.focus({preventScroll:true});
        function persist(){const value=field.value.trim(),record=C.getData().notes.find(v=>String(v.id)===String(n.id));if(!value||!record||record.publicPublished||["pending","published"].includes(record.publicModerationStatus)||value===record.text)return;record.text=value;record.updatedAt=new Date(Math.max(Date.now(),(Date.parse(record.updatedAt)||0)+1)).toISOString();C.save();window.dispatchEvent(new Event("setka:v34-sync-request"))}
        field.addEventListener("input",persist);field.addEventListener("blur",()=>{persist();p.textContent=C.getData().notes.find(v=>String(v.id)===String(n.id))?.text||n.text;field.replaceWith(p)},{once:true});
      };card.append(edit)
    }
    return card
  }
  function mountDayNoteCards(parent,notes,pendingId,row){
    const list=document.createElement("div");list.className="st-day-note-cards";parent.append(list);
    for(const n of chronologicalNotes(notes)){if(pendingId&&String(n.id)===pendingId)continue;list.append(dayNoteCard(n,row))}
    return list
  }
  function mountTodayNoteEditor(parent,retained){
    const slot=document.createElement("div");slot.className="st-day-note-slot";parent.append(slot);
    const panel=retained||document.createElement("div");panel.className="st-day-note-panel";panel.id="stTodayNotePanel";
    if(!retained)panel.hidden=true;
    let animation=null,transitioning=false;
    const reduced=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const toggle=dayButton(slot,"Добавить заметку","",()=>{
      if(transitioning)return;
      if(!panel.hidden){if(panel.querySelector("form")?.dataset.pendingNoteId)return;panel.querySelector("form")?.stopDictation?.();panel.querySelector("textarea")?.blur();setOpen(false)}
      else{if(!panel.querySelector("form"))mountNoteEditor(panel,{id:"stTodayNoteText",allowStates:true,origin:"day",onSaved:id=>panel.onDayNoteSaved?.(id)});setOpen(true)}
    });
    toggle.querySelector("span")?.remove();toggle.classList.add("st-day-note-toggle");
    const icon=document.createElement("span");icon.className="st-day-note-toggle-icon";icon.innerHTML=dayIcon("M12 5v14M5 12h14");icon.setAttribute("aria-hidden","true");toggle.prepend(icon);toggle.setAttribute("aria-controls",panel.id);slot.append(panel);
    function paint(open=!panel.hidden){toggle.setAttribute("aria-expanded",String(open));slot.dataset.open=String(open)}
    function setOpen(open,done=()=>{}){
      animation?.cancel();const from=panel.hidden?0:panel.getBoundingClientRect().height;
      panel.hidden=false;paint(open);
      const to=open?panel.scrollHeight:0;
      if(reduced()||!panel.animate){panel.hidden=!open;done();return}
      transitioning=true;animation=panel.animate([{height:from+"px",opacity:open?0:1,paddingBottom:open?"0px":"13px"},{height:to+"px",opacity:open?1:0,paddingBottom:open?"13px":"0px"}],{duration:260,easing:"cubic-bezier(.22,.8,.25,1)"});
      animation.onfinish=()=>{panel.hidden=!open;animation=null;transitioning=false;done()};
    }
    function saved(id){
      if(!slot.isConnected)return;
      const list=parent.querySelector(".st-day-note-cards"),field=panel.querySelector("textarea"),note=C.getData().notes.find(n=>String(n.id)===String(id));
      if(!list||!note)return;
      const wrap=window.__SETKA_SHEET_LAYOUT_V1__?.getScroller?.()||parent.parentElement,top=wrap?.scrollTop||0;
      slot.dataset.savingNote="true";transitioning=true;paint(false);
      // Capture the written field before keyboard dismissal. All coordinates
      // are relative to the scrolling dashboard, not the mobile viewport.
      parent.classList.add("st-day-note-motion");
      const relative=el=>{const p=parent.getBoundingClientRect(),r=el.getBoundingClientRect();return {left:r.left-p.left,top:r.top-p.top,width:r.width,height:r.height}};
      const start=relative(field||panel),panelHeight=panel.getBoundingClientRect().height,wasEmpty=!list.children.length;
      const card=dayNoteCard(note);list.prepend(card);
      panel.hidden=true;
      const finishRect=relative(card),height=card.getBoundingClientRect().height;
      const finalize=()=>{
        panel.hidden=true;panel.replaceChildren();paint(false);
        card.style.visibility="";if(card.parentElement?.classList.contains("st-day-note-reveal"))card.parentElement.replaceWith(card);
        parent.classList.remove("st-day-note-motion");transitioning=false;
        if(slot.isConnected){parent.refreshAfterDayNote?.(id);delete slot.dataset.savingNote;
          if(parent.dataset.noteLinkedRefresh==="true"){delete parent.dataset.noteLinkedRefresh;dayRefresh()}}
      };
      if(reduced()||!card.animate||!panel.animate||start.width<=0||height<=0){field?.blur();finalize();return}
      panel.hidden=false;card.style.visibility="hidden";
      const reveal=document.createElement("div");reveal.className="st-day-note-reveal";card.before(reveal);reveal.append(card);
      const ghost=card.cloneNode(true);ghost.removeAttribute("data-note-id");ghost.setAttribute("aria-hidden","true");ghost.classList.add("st-day-note-flight");ghost.style.visibility="visible";
      const place=r=>({left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px"});
      Object.assign(ghost.style,place(start));parent.append(ghost);
      const time=ghost.querySelector("time");
      const timing={duration:380,easing:"cubic-bezier(.22,.8,.25,1)",fill:"both"};
      // The editor contracts in normal document flow. The empty new card
      // expands in that same flow, moving existing notes continuously.
      const gap=parseFloat(getComputedStyle(list).rowGap)||0,parentGap=parseFloat(getComputedStyle(parent).rowGap)||0;
      const collapse=panel.animate([{height:panelHeight+"px",paddingBottom:"13px",opacity:1},{height:"0px",paddingBottom:"0px",opacity:0}],timing);
      const grow=reveal.animate([{height:"0px",marginBottom:wasEmpty?"0px":-gap+"px"},{height:height+"px",marginBottom:"0px"}],timing);
      const enter=wasEmpty?list.animate([{marginTop:-parentGap+"px"},{marginTop:"0px"}],timing):null;
      const flight=ghost.animate([place(start),place(finishRect)],timing);
      const fade=time?.animate([{opacity:0},{opacity:1}],timing);
      // The flying card is the only visible copy of the written text.
      if(field)field.style.visibility="hidden";
      field?.blur();if(wrap)wrap.scrollTop=top;
      Promise.allSettled([collapse.finished,grow.finished,flight.finished,enter?.finished,fade?.finished].filter(Boolean)).then(()=>{
        ghost.remove();panel.hidden=true;collapse.cancel();grow.cancel();enter?.cancel();flight.cancel();fade?.cancel();finalize()
      });
    }
    // Retained drafts carry their original save callback. Route it to the
    // current mounted slot rather than a detached wrapper after other edits.
    panel.onDayNoteSaved=saved;
    paint();
  }
  function showNotes(){
    C.setNav("notes");
    const b=C.screen("Заметки","","МОЯ ПАМЯТЬ",showMe);
    mountNoteEditor(b,{onSaved:refreshNotesFeed});
    window.SetkaAIBridgeV1?.mountPending(b,"note",{position:"append",refresh:refreshNotesFeed,seen:true});
    const archive=mountArchiveControls(b,"notes","История заметок",refreshNotesFeed);
    const list=document.createElement("div");list.id="stNotesFeed";list.archiveControls=archive;list.className="st-notes-list";list.setAttribute("role","feed");list.setAttribute("aria-label","История заметок от новых к старым");b.appendChild(list);
    refreshNotesFeed();
  }

  function showSessions(){
    C.setNav("me");const sessions=usableSessions().map(session=>({session,startedAt:session.startedAt})),free=window.SetkaObservationsV1.visiblePlayPeriods(window.SetkaObservationsV1.freePlayPeriods(C.getData().patternExposures||[])).map(period=>({period,startedAt:period.startedAt}));
    const b=C.screen("История сессий","Твоя история использования SETKA — без технических данных.","МОЯ ИСТОРИЯ",showMe);
    const history=[...sessions,...free].sort((a,b)=>Date.parse(b.startedAt)-Date.parse(a.startedAt));
    if(!history.length){b.innerHTML='<div class="st-empty">Сессий пока нет.</div>';return}
    for(const item of history){
      if(item.period){const g=item.period;action(b,"Свободная игра со сквишами",dt(g.startedAt)+" · "+fmt(g.durationMs),()=>showFreePlayDetail(g,showSessions));continue}
      const s=item.session,mood=(s.preState||s.postState)?face(s.preState)+" → "+face(s.postState):"без оценки";
      action(b,isFreeExploration(s)?"Свободная игра со сквишами":intentLabel(s.requestKey),dt(s.startedAt)+" · "+mood+" · "+fmt(recordedSessionPlayMs(s)),()=>showSessionDetail(s.id));
    }
  }

  function showFreePlayDetail(period,back=showSessions){
    C.setNav("me");const b=C.screen("Свободная игра со сквишами",dt(period.startedAt),"ИСТОРИЯ ИГРЫ",back);
    const usage=new Map();for(const x of period.exposures||[]){const key=x.configKey||x.patternId||x.exposureId;let u=usage.get(key);if(!u){u={...x,durationMs:0,count:0};usage.set(key,u)}u.durationMs+=Number(x.durationMs)||0;u.count++}
    simpleCard(b,"Время со сквишами",fmt(period.durationMs)+" · "+new Set((period.exposures||[]).map(x=>x.patternId).filter(Boolean)).size+" сквишей");
    const title=document.createElement("h3");title.textContent="Сквиши и конфигурации";b.append(title);
    for(const [index,u] of [...usage.values()].sort((a,b)=>b.durationMs-a.durationMs).entries()){
      const name=Setka.getPatternTitle?.(u.patternId)||u.patternId||"Сквиш",sub=fmt(u.durationMs)+" · просмотров: "+u.count;
      if(u.config)action(b,name,sub,()=>{C.hideLayer();Setka.openConfig?.(clone(u.config),{type:"history",id:period.id+"-"+index,patternId:u.patternId})});else simpleCard(b,name,sub)
    }
  }
  function sessionUsage(s){
    const map=new Map();
    for(const u of s.usage||[]){
      if(!u?.config)continue;
      const key=u.configKey||Setka.configKey?.(u.config)||JSON.stringify(u.config);
      let r=map.get(key);if(!r){r={key,config:clone(u.config),ms:0,saved:false};map.set(key,r)}
      r.ms+=Number(u.durationMs)||0;r.saved=r.saved||!!u.saved;
    }
    return [...map.values()].sort((a,b)=>b.ms-a.ms);
  }

  function pulseForSession(sid){
    const a=(C.pulse?.realHeartRates(C.getData().physio?.samples)||[]).filter(x=>x.sessionId===sid);
    if(!a.length)return null;const vals=a.map(x=>Number(x.value));
    return{avg:Math.round(vals.reduce((p,q)=>p+q,0)/vals.length),min:Math.min(...vals),max:Math.max(...vals)};
  }

  function showSessionDetail(sid){
    C.setNav("me");const d=C.getData(),s=d.sessions.find(x=>x.id===sid);if(!s)return showSessions();
    const b=C.screen(intentLabel(s.requestKey),dt(s.startedAt),"СЕССИЯ",showSessions);
    const mood=document.createElement("div");mood.className="st-card";
    mood.innerHTML=`<div class="st-row"><div class="st-grow"><b>Состояние</b><div class="st-muted">До → после</div></div><div class="st-stat">${face(s.preState)} → ${face(s.postState)}</div></div><div class="st-user-metric">Время в SETKA: ${fmt(sessionDuration(s))}</div>`;
    b.appendChild(mood);

    const usage=sessionUsage(s);
    if(usage.length){
      const l=document.createElement("div");l.className="st-label";l.textContent="Паттерны этой сессии";b.appendChild(l);
      usage.slice(0,5).forEach((u,i)=>action(b,i===0?"Самый используемый вариант":"Ещё один вариант",`${fmt(u.ms)}${u.saved?" · сохранён ♥":""}`,()=>{C.hideLayer();Setka.openConfig?.(clone(u.config),{type:"history",id:`${sid}-${i}`,sessionId:sid})}));
    }

    const notes=d.notes.filter(n=>n.sessionId===sid);
    if(notes.length){
      const l=document.createElement("div");l.className="st-label";l.textContent="Заметки";b.appendChild(l);
      for(const n of notes)renderNoteCard(b,n,{compact:true});
    }

    const p=pulseForSession(sid);
    if(p)simpleCard(b,"Пульс во время сессии",`В среднем ${p.avg} уд/мин, диапазон ${p.min}–${p.max}. Это просто наблюдение за этой сессией, без вывода о причине изменений.`);
  }

  function observationData(){
    const sessions=usableSessions(),req=new Map(),pre=new Map(),parts=new Map(),usage=new Map();
    let improved=0,comparable=0;
    for(const s of sessions){
      if(s.requestKey)req.set(s.requestKey,(req.get(s.requestKey)||0)+1);
      if(s.preState)pre.set(Number(s.preState),(pre.get(Number(s.preState))||0)+1);
      parts.set(daypart(s.startedAt),(parts.get(daypart(s.startedAt))||0)+1);
      if(s.preState!=null&&s.postState!=null&&Number.isFinite(Number(s.preState))&&Number.isFinite(Number(s.postState))){comparable++;if(Number(s.postState)>Number(s.preState))improved++}
      for(const u of s.usage||[]){
        if(!u?.config)continue;const key=u.configKey||Setka.configKey?.(u.config)||JSON.stringify(u.config);
        let r=usage.get(key);if(!r){r={key,config:clone(u.config),ms:0,sessions:new Set(),requests:new Map(),saved:false};usage.set(key,r)}
        r.ms+=Number(u.durationMs)||0;r.sessions.add(s.id);r.saved=r.saved||!!u.saved;
        if(s.requestKey)r.requests.set(s.requestKey,(r.requests.get(s.requestKey)||0)+1);
      }
    }
    const top=m=>[...m.entries()].sort((a,b)=>b[1]-a[1])[0]||null;
    const patterns=[...usage.values()].sort((a,b)=>b.ms-a.ms);
    return{sessions,topReq:top(req),topPre:top(pre),topPart:top(parts),patterns,improved,comparable};
  }

  function showInsights(){
    C.setNav("me");const x=observationData();
    const b=C.screen("Мои наблюдения","SETKA собирает твою историю в понятные закономерности. Здесь нет скрытых технических показателей — только то, что может быть полезно тебе.","ДЛЯ МЕНЯ",showMe);
    if(x.sessions.length<2){simpleCard(b,"Пока рано делать выводы","После нескольких сессий здесь появятся твои повторяющиеся запросы, состояния и любимые варианты паттернов.");return}

    if(x.topReq)simpleCard(b,"Чаще всего ты приходишь с запросом",`${intentLabel(x.topReq[0])}. Это встречалось в ${x.topReq[1]} из ${x.sessions.length} сессий.`);
    if(x.topPre)simpleCard(b,"Чаще всего в начале",`Ты отмечала состояние ${face(x.topPre[0])}. Со временем можно будет сравнить, какие паттерны ты выбираешь именно в таком состоянии.`);
    if(x.topPart)simpleCard(b,"Твой привычный момент",`Чаще всего SETKA открывается ${x.topPart[0]}.`);
    if(x.comparable>=2)simpleCard(b,"Что происходило после сессий",`В ${x.improved} из ${x.comparable} сессий итоговая самооценка была выше начальной. Это наблюдение по твоим отметкам, а не доказательство причины.`);

    if(x.patterns.length){
      const l=document.createElement("div");l.className="st-label";l.textContent="Твои наиболее используемые варианты";b.appendChild(l);
      x.patterns.slice(0,3).forEach((p,i)=>{
        const req=[...p.requests.entries()].sort((a,b)=>b[1]-a[1])[0];
        const sub=[fmt(p.ms),`${p.sessions.size} сесс.`,req?`чаще при «${intentLabel(req[0])}»`:"",p.saved?"сохранён ♥":""].filter(Boolean).join(" · ");
        action(b,i===0?"Чаще всего":"Следующий по времени",sub,()=>{C.hideLayer();Setka.openConfig?.(clone(p.config),{type:"personal",id:p.key})});
      });
    }
  }

  function showPulse(){
    C.setNav("pulse");
    const b=C.screen("Пульс","Измерения настоящего датчика и их связь с твоими сессиями.","МОИ ДАННЫЕ",showMe);
    const root=document.createElement("div");root.id="stPulseReal";b.appendChild(root);
    if(C.pulse)C.pulse.render();else root.innerHTML='<div class="st-empty">Подготавливаем подключение датчика…</div>';
  }
  window.addEventListener("setka:pulse-ready",()=>{if(document.querySelector("#st34Layer .st-title")?.textContent==="Пульс")C.pulse?.render()});

  async function resetLocal(){
    const root=document.querySelector("#st34Layer #stBody");
    if(!await C.inlineConfirm(root,{title:"Очистить историю на устройстве?",body:"Локальные сессии, состояния и заметки будут удалены. Сохранённый архив аккаунта останется на сервере.",accept:"Очистить историю"}))return;
    if(await C.clearLocalHistory())location.reload();else C.inlineStatus(root,"Не удалось очистить историю. Попробуй ещё раз.","error");
  }

  function eventCategoryButton(parent,label,selected,onClick,key){const info=key?eventDisplay(key,label):eventCatalogRows(C.getData()).find(x=>x.label===label)||{label,path:entityIconPath("plus")};const button=newEventTile(parent,info,{selected},onClick);if(!onClick){button.setAttribute("aria-disabled","true");button.tabIndex=-1}return button}
  C.eventCategoryButton=eventCategoryButton;
  function showEvents(){
    C.setNav("events");
    const b=C.screen("События","Что произошло?","SETKA",C.showToday),d=C.getData();
    const editor=document.createElement("section");editor.className="st-card";b.append(editor);
    const header=document.createElement("div");header.className="st-event-input-heading";const heading=document.createElement("b");heading.textContent="Мои события";const manage=document.createElement("button");manage.type="button";manage.className="st-day-plus st-dashboard-toggle";manage.innerHTML=dashboardActionIcon("plus");manage.setAttribute("aria-label","Управление событиями");manage.setAttribute("aria-expanded","false");header.append(heading,manage);editor.append(header);
    const options=document.createElement("div");options.className="st-event-primary-choices st-unified-event-grid";editor.append(options);
    editor.classList.add("st-event-input-card","st-observation-dashboard");
    const picked=new Map(),draftStates=new Map();let draftMood=null,busy=false,receipt=null,manager=null;
    const details=document.createElement("div");details.hidden=true;editor.append(details);
    const controls=document.createElement("div");controls.className="st-event-primary-controls st-note-context-tools";details.append(controls);
    const moodControl=C.mountLinkedMoodPicker(controls,()=>draftMood,m=>{if(busy||receipt)return false;draftMood=m;return true});
    const chips=document.createElement("div");chips.className="st-context-selected-marks";let stateControl=null;
    function drawStates(){renderSelectedStateMarks(chips,[...draftStates.values()],x=>stateControl?.openState?.(x.name));stateControl?.refreshSelection?.()}
    stateControl=C.noteStatePicker?.(controls,x=>{if(busy||receipt)return false;const key=x.stateId||x.name.toLowerCase();if(x.remove)draftStates.delete(key);else draftStates.set(key,x);drawStates();return true},()=>[...draftStates.values()].map(x=>x.name),{allowUnrated:true,getSelected:()=>[...draftStates.values()]});
    const noteBtn=document.createElement("button");noteBtn.type="button";noteBtn.className="st34-note-state-add";noteBtn.innerHTML=dayIcon("M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8");noteBtn.setAttribute("aria-label","Добавить заметку");controls.append(noteBtn,chips);
    const noteBox=document.createElement("textarea");noteBox.className="st-textarea st-context-note-panel";noteBox.placeholder="Что хочется записать?";noteBox.maxLength=5000;noteBox.hidden=true;controls.append(noteBox);
    noteBtn.onclick=()=>{if(busy||receipt)return;const open=noteBox.hidden;if(open)closeContextPanels(controls,noteBox);noteBox.hidden=!open;if(open)noteBox.focus({preventScroll:true})};
    noteBox.oninput=()=>noteBtn.classList.toggle("has-linked-state",!!noteBox.value.trim());
    const submit=document.createElement("button");submit.type="button";submit.className="st-primary";submit.textContent="Добавить событие";submit.hidden=true;submit.disabled=true;editor.append(submit);
    const status=document.createElement("p");status.className="st-day-small";status.setAttribute("role","status");editor.append(status);
    function reset(){picked.clear();draftStates.clear();draftMood=null;noteBox.value="";noteBtn.classList.remove("has-linked-state");closeContextPanels(controls);drawStates();moodControl.update();receipt=null}
    function drawOptions(){options.replaceChildren();for(const [key,label,path] of linkedEventCatalog(C.getData()))newEventTile(options,{key,label,path},{selected:picked.has(key)},()=>{if(busy||receipt)return;if(picked.has(key))picked.delete(key);else picked.set(key,{key,label});if(!picked.size)reset();status.textContent="";drawOptions()});details.hidden=!!manager||!picked.size;submit.hidden=!!manager||!picked.size;submit.disabled=busy||!picked.size;submit.textContent=receipt?"Повторить сохранение":picked.size>1?"Добавить события":"Добавить событие";noteBox.disabled=busy||!!receipt}
    submit.onclick=async()=>{if(busy||!picked.size)return;busy=true;submit.disabled=true;try{if(!receipt)receipt=C.commitObservationDraft({trigger:"event",events:[...picked.values()],states:[...draftStates.values()],mood:draftMood,text:noteBox.value});else C.save();if(!receipt)throw Error("Проверь выбранные события и состояния.");if(C.whenSaved&&!await C.whenSaved()){status.textContent="Запись уже создана в памяти. Повтори сохранение.";return}reset();status.textContent="Сохранено.";refreshEventHistory()}catch(e){status.textContent=e.message||"Не удалось сохранить."}finally{busy=false;drawOptions()}};
    manage.onclick=()=>{if(busy||receipt)return;if(manager){manager.root.remove();manager=null;manage.setAttribute("aria-expanded","false");manage.innerHTML=dashboardActionIcon("plus");options.hidden=false;drawOptions();return}options.hidden=true;details.hidden=true;submit.hidden=true;manager=eventCatalogManager(editor);manage.setAttribute("aria-expanded","true");manage.innerHTML=dashboardActionIcon("minus")};
    drawOptions();b.refreshEventScreen=()=>{refreshEventHistory();if(!manager&&!busy)drawOptions()};
    window.SetkaAIBridgeV1?.mountPending(b,"event",{position:"append",refresh:()=>refreshEventHistory(),seen:true});
    const section=daySection(b,"История событий");section.replaceChildren();const archive=mountArchiveControls(section,"events","История событий",refreshEventHistory);const history=document.createElement("div");section.append(history);function refreshEventHistory(){history.replaceChildren();const all=window.SetkaObservationsV1.eventObservations(C.getData()).slice().reverse(),rows=archive.render(all,e=>{const ctx=eventContext(e);return ctx.displayMood==null?"#aaa":ctx.color});
    if(!rows.length){const p=document.createElement("p");p.className="st-day-small";p.textContent=archiveView("events").calendar?"За этот день нет событий.":"Здесь появятся события, отмеченные в любом разделе.";history.append(p)}
    for(const e of rows)renderEventHistoryCard(history,e,()=>{refreshEventHistory();drawOptions()});
  }refreshEventHistory();
  }
  C.showEvents=showEvents;

  function showMe(){
    C.setNav("me");const d=C.getData(),sessions=usableSessions();
    const b=C.screen("Я","","МОЯ SETKA",C.showPatterns);
    const phase=window.__SETKA_PRIVATE_CORPUS_V40__?.status?.()?.loadState;
    if(phase==="loading"||phase==="error"){
      const notice=document.createElement("div");notice.className="st-card st-account-archive-message";
      notice.textContent=phase==="loading"?"Загружаем личную историю из аккаунта SETKA…": "Облачный архив пока недоступен. На этом устройстве показаны только уже сохранённые данные.";
      b.appendChild(notice);
    }
    if(sessions.length>=2)action(b,"Мои наблюдения","Какие запросы, состояния и паттерны повторяются",showInsights);
    else action(b,"Мои наблюдения","Появятся после нескольких сессий",showInsights);
    const freeCount=window.SetkaObservationsV1.visiblePlayPeriods(window.SetkaObservationsV1.freePlayPeriods(d.patternExposures||[])).length;
    action(b,"История сессий",phase==="loading"&&!sessions.length&&!freeCount?"Загружаем из аккаунта…":`${sessions.length} сессий${freeCount?" · "+freeCount+" периодов свободной игры":""}`,showSessions);
    window.SetkaAIBridgeV1?.mountEntry(b);
    action(b,"Очистить мою историю","Удалить данные этой копии с устройства",resetLocal);
  }

  // Read-only day projection for the existing reverse card surfaces.
  C.dayPanoramaDays=()=>{const d=C.getData(),out=new Map();for(const [day,row] of dayRows(d)){
    const moods=visibleDayMoods(row).map(e=>e.payload.value);
    const events=dayEventObservations(row).map(e=>({key:e.key,label:e.label||e.key}));
    const states=dayStateObservations(row).map(e=>({name:d.symptoms?.find(x=>x.id===e.symptomId)?.name||e.label||"Состояние",intensity:Number.isInteger(e.intensity)?e.intensity:null}));
    const notes=(row.notes||[]).length,pulse=Boolean(row.pulse),played=Boolean(row.played);
    if(moods.length||events.length||states.length||notes||pulse||played)out.set(day,{moods,events,states,notes,pulse,played});
  }return out};
  // Read-only details for the selected panorama day; never writes or copies records to storage.
  C.dayPanoramaDetails=(start,end=start)=>{
    const d=C.getData(),out={mood:[],state:[],event:[],note:[],session:[],pulse:[]};
    const time=(x,at=x.observedAt)=>{if(x.timeScopeV1==="day"||scopeOf(x)==="day")return "За день";const t=Date.parse(at),offset=x.localOffsetMinutes??x.payload?.localOffsetMinutes;if(!Number.isFinite(t))return "";return Number.isFinite(offset)?new Date(t+offset*60000).toISOString().slice(11,16):new Date(t).toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})};
    for(const [day,r] of [...dayRows(d).entries()].sort((a,b)=>a[0].localeCompare(b[0]))){
      if(day<start||day>end)continue;
      for(const e of visibleDayMoods(r))out.mood.push({title:DAY_MOOD_NAMES[e.payload.value-1],time:time(e,e.payload.observedAt||e.wallAt),color:dayMoodColor(e.payload.value),day});
      for(const x of dayStateObservations(r))out.state.push({title:d.symptoms?.find(y=>y.id===x.symptomId)?.name||x.label||"Состояние",detail:Number.isInteger(x.intensity)?x.intensity+"/10":"Без оценки",time:time(x),day});
      for(const x of dayEventObservations(r))out.event.push({key:String(x.key||x.label),title:x.label||x.key||"Событие",time:time(x),day});
      for(const x of r.notes||[])out.note.push({title:x.noteType==="voice"?"Голосовая заметка":"Заметка",detail:String(x.text||""),time:time(x),day});
      const sessionStart=out.session.length,pulseStart=out.pulse.length;
      if(r.played||r.pulse)for(const x of journalItems(d,r))if(x.kind==="session"||x.kind==="pulse")out[x.kind].push({title:x.title,detail:x.sub,time:time(x,x.at),day});
      if(r.played&&out.session.length===sessionStart)out.session.push({title:"Время со сквишами",detail:fmt(r.ms),day});
      if(r.pulse&&out.pulse.length===pulseStart)out.pulse.push({title:"Подключение датчика",detail:"Нет сохранённых измерений за этот день",day});
    }
    return out;
  };
  C.showToday=showToday;C.showAIToday=()=>{const now=new Date();daySelected=dayKey(now);dayMonth=new Date(now.getFullYear(),now.getMonth(),1);dayEditDate=null;dayPeriodView=null;showToday();return true};C.showDayJournal=showDayJournal;
  C.showMe=showMe;
  // An archive may finish loading after Notes is already open. Repaint that view without losing data.
  for(const event of ["setka:v40-private-corpus-load","setka:v40-private-corpus-restored","setka:guest-archive-restored","setka:personal-archive-restored","setka:states-restored"])window.addEventListener(event,()=>{
    const layer=document.getElementById("st34Layer"),title=layer?.querySelector(".st-title")?.textContent?.trim();
    if(!layer||layer.classList.contains("hidden"))return;
    // Do not discard drafts if an account refresh finishes while the user is typing.
    if(title==="Заметки")refreshNotesFeed();
    else if(title==="События")layer.querySelector("#stBody")?.refreshEventScreen?.();
    else if(title==="Я")showMe();
    else if(title==="Сегодня"){
      // Do not interrupt an active keyboard, dictation or in-flight note save on archive hydration.
      const form=layer.querySelector(".st-day-note-panel:not([hidden]) form");
      if(layer.querySelector(".st-day-note-slot[data-saving-note]")||form&&(form.contains(document.activeElement)||form.dataset.pendingNoteId||form.querySelector(".st-note-mic:not([data-phase=idle])")))return;
      dayRefresh();
    }
    else if(title==="Журнал дня")showDayJournal(false);
  });
  // Cycle context is private unless the existing ALMA consent permits sharing.
  C.saveCycleNote=async ({text,day,lotus,events,mood})=>{
    if(!window.SETKA_ALMA_CYCLE_LINK_V1?.status?.().sharing)return false;
    text=String(text||"").trim().slice(0,5000);if(!text||!/^\d{4}-\d{2}-\d{2}$/.test(day)||![1,3,5,7].includes(lotus?.petals)||!["#ff435f","#4fd39a","#48a8ff","#c45cff"].includes(lotus.color)||!Number.isInteger(lotus.day)||lotus.day<1||lotus.day>400)return false;
    const d=C.getData(),now=new Date().toISOString(),r=dayRows(d).get(day),states=[...activeDayStates(r)].filter(([,x])=>x.selected).map(([id,x])=>({id,name:(d.symptoms||[]).find(s=>s.id===id)?.name||x.label||"Состояние",intensity:x.intensity??null}));
    const fields=dayObservationFields(day,day===dayKey(new Date())?"moment":"day",null);if(!fields)return false;
    const n=C.createNoteRecord({text,...fields,updatedAt:now,noteOriginV1:"cycle",noteContextV1:{version:1,kind:"cycle",day,lotus:{day:lotus.day,petals:lotus.petals,color:lotus.color},mood:[1,2,3,4,5].includes(mood)?mood:null,states,events:(Array.isArray(events)?events:[]).slice(0,100).map(x=>({key:"cycle:"+String(x.label||"").slice(0,100),label:String(x.label||"").slice(0,100),symbol:String(x.icon||"✦").slice(0,4)}))}});
    if([1,2,3,4,5].includes(mood)){n.noteMoodV1=mood;n.noteMoodAtV1=n.observedAt;n.noteMoodOffsetV1=n.localOffsetMinutes}if(!C.storeNoteRecord(n))return false;C.save();if(C.whenSaved&&!await C.whenSaved()){d.notes=d.notes.filter(x=>x.id!==n.id);C.save();return false}C.recordEvent("note_create",{noteId:n.id,noteType:"text"},false);window.dispatchEvent(new Event("setka:v34-sync-request"));return true
  };
  C.showNotes=showNotes;
  C.refreshNotesFeed=refreshNotesFeed;
  C.showSessions=showSessions;
  C.showSessionDetail=showSessionDetail;
  C.showPhysio=showPulse;
  C.showUserInsights=showInsights;
  C.renderParticipantNoteCard=renderNoteCard;

  // Core v34 registered its bottom-nav listener before this module. Intercept only
  // Today / Me in capture phase so those tabs always use the participant-facing views.
  document.addEventListener("click",e=>{
    const btn=e.target?.closest?.("#st34Nav button[data-p]");if(!btn)return;
    if(btn.dataset.p!=="today"&&btn.dataset.p!=="me")return;
    e.preventDefault();e.stopImmediatePropagation();
    if(btn.dataset.p==="today")showToday();else showMe();
  },true);

  restoreDaySettings();
  window.__SETKA_PARTICIPANT_UI_V34__=true;
})();
