(function initSurvivorFile() {
  if (globalThis.mgLoadBlocked) return;
  if (globalThis.document?.readyState === 'loading' && (!globalThis.MGI18N?.has('survivor') || !MGI18N.has('score'))) {
    // mg-recovery begin
    function mgLoadFailed() {
      if (window.mgLoadBlocked) return;
      window.mgLoadBlocked = true;
      const box = document.createElement('dialog');
      box.id = 'mgLoadError';
      box.textContent = "遊戲尚未載入完成，請連上網路後重新整理。";
      box.oncancel = e => e.preventDefault();
      (document.body || document.documentElement).append(box);
      box.showModal();
      window.addEventListener('online', () => location.reload(), {once:true});
    }
    // mg-recovery end
    globalThis.resumeSurvivor = initSurvivorFile;
    globalThis.survivorStartupFailed = mgLoadFailed;
    // Old pages have already queued scripts without guards. Parse the remaining
    // script tags into an inert template so the document can still finish loading.
    document.write('<script src="startup.js" onerror="survivorStartupFailed()"><\/script>' +
      '<script>if (window.mgLoadBlocked) document.write("<template>");<\/script>');
    return;
  }
// Giant plaster hands trial Boss definition.
SURVIVOR_DEFAULTS.gallery.bosses.push({
  "id": "stone-hands",
  "name": SurvivorZh['trial.stone-hands'].name,
  "artId": "character/stone-hands",
  "hp": 2600,
  "radius": 32,
  "speed": 45,
  "phases": [
    {
      "threshold": 1,
      "speed": 1
    },
    {
      "threshold": 0.5,
      "speed": 1.2
    }
  ],
  "weakpoint": {
    "version": 1,
    "armorMultiplier": 0.15,
    "criticalMultiplier": 2,
    "warning": 0.15,
    "closing": 0.25,
    "parts": [
      {
        "id": "core",
        "anchor": "weakpoint",
        "radiusScale": 1,
        "angleDegrees": 0,
        "arcDegrees": 360,
        "mode": "any",
        "duration": 0.6,
        "conditions": [
          {
            "type": "bait"
          }
        ]
      }
    ]
  },
  "moves": [
    {
      "id": "hand-slam",
      "name": SurvivorZh['trial.stone-hands.hand-slam'].name,
      "minPhase": 1,
      "weight": 1,
      "ai": {
        "minDistance": 0,
        "maxDistance": 600,
        "angleWeight": 0,
        "phaseWeight": 0,
        "offscreen": true
      },
      "blocks": {
        "version": 1,
        "moves": [
          {
            "id": "move",
            "trigger": {
              "event": "onSelect"
            },
            "shape": {
              "type": "circle",
              "radius": 58,
              "angle": 0
            },
            "timing": {
              "windup": 0.95,
              "active": 0.3,
              "recovery": 0.8,
              "cooldown": 0.4
            },
            "effect": {
              "damage": 16,
              "speed": 0,
              "sequence": {
                "count": 4,
                "phaseCount": 6
              },
              "slam": {
                "reach": 260,
                "hands": 1
              },
              "expose": {
                "seconds": 0.7
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "hand-slam"
            }
          }
        ]
      }
    },
    {
      "id": "hand-clap",
      "name": SurvivorZh['trial.stone-hands.hand-clap'].name,
      "minPhase": 1,
      "weight": 1,
      "ai": {
        "minDistance": 0,
        "maxDistance": 600,
        "angleWeight": 0,
        "phaseWeight": 0,
        "offscreen": true
      },
      "blocks": {
        "version": 1,
        "moves": [
          {
            "id": "move",
            "trigger": {
              "event": "onSelect"
            },
            "shape": {
              "type": "circle",
              "radius": 92,
              "angle": 0
            },
            "timing": {
              "windup": 1.25,
              "active": 0.35,
              "recovery": 1.1,
              "cooldown": 0.5
            },
            "effect": {
              "damage": 22,
              "speed": 0,
              "slam": {
                "reach": 260,
                "hands": 2
              },
              "expose": {
                "seconds": 1
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "hand-clap"
            }
          }
        ]
      }
    }
  ]
});
})();
