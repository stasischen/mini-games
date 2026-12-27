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
// Bouncing shaved-ice trial Boss definition.
SURVIVOR_DEFAULTS.gallery.bosses.push({
  "id": "snow-cone",
  "name": SurvivorZh['trial.snow-cone'].name,
  "artId": "character/snow-cone",
  "hp": 2200,
  "radius": 30,
  "speed": 70,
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
    "armorMultiplier": 0.2,
    "criticalMultiplier": 3,
    "warning": 0.15,
    "closing": 0.25,
    "parts": [
      {
        "id": "core",
        "anchor": "weakpoint",
        "radiusScale": 1,
        "angleDegrees": 180,
        "arcDegrees": 160,
        "mode": "any",
        "duration": 2,
        "conditions": [
          {
            "type": "wall-stun"
          }
        ]
      }
    ]
  },
  "moves": [
    {
      "id": "snow-throw",
      "name": SurvivorZh['trial.snow-cone.snow-throw'].name,
      "minPhase": 1,
      "weight": 3,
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
              "radius": 46,
              "angle": 0
            },
            "timing": {
              "windup": 0.85,
              "active": 0.2,
              "recovery": 0.5,
              "cooldown": 0.3
            },
            "effect": {
              "damage": 11,
              "speed": 0,
              "sequence": {
                "count": 3,
                "phaseCount": 5
              },
              "lob": {
                "reach": 400,
                "artId": "move/snowball"
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "snow-throw"
            }
          }
        ]
      }
    },
    {
      "id": "snow-bounce",
      "name": SurvivorZh['trial.snow-cone.snow-bounce'].name,
      "minPhase": 1,
      "weight": 1,
      "ai": {
        "minDistance": 0,
        "maxDistance": 600,
        "angleWeight": 0,
        "phaseWeight": 0.5,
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
              "radius": 30,
              "angle": 0
            },
            "timing": {
              "windup": 1.2,
              "active": 3.6,
              "recovery": 0.6,
              "cooldown": 0.4
            },
            "effect": {
              "damage": 14,
              "speed": 0,
              "bounce": {
                "speed": 400,
                "walls": 3
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "snow-bounce"
            }
          }
        ]
      }
    }
  ]
});
})();
