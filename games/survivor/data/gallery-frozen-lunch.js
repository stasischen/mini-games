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
// Frozen lunchbox and steam vent trial Boss definition.
SURVIVOR_DEFAULTS.gallery.bosses.push({
  "id": "frozen-lunch",
  "name": SurvivorZh['trial.frozen-lunch'].name,
  "artId": "character/frozen-lunch",
  "hp": 2400,
  "radius": 30,
  "speed": 45,
  "phases": [
    {
      "threshold": 1,
      "speed": 1
    },
    {
      "threshold": 0.5,
      "speed": 1.15
    }
  ],
  "vents": {
    "count": 3,
    "distance": 105,
    "radius": 34,
    "rest": 2.2,
    "warning": 0.9,
    "active": 2.4,
    "damage": 8
  },
  "weakpoint": {
    "version": 1,
    "armorMultiplier": 0.2,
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
        "duration": 3,
        "conditions": [
          {
            "type": "environment"
          }
        ]
      }
    ]
  },
  "moves": [
    {
      "id": "ice-slide",
      "name": SurvivorZh['trial.frozen-lunch.ice-slide'].name,
      "minPhase": 1,
      "weight": 1,
      "ai": {
        "minDistance": 0,
        "maxDistance": 600,
        "angleWeight": 0,
        "phaseWeight": 0.3,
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
              "type": "line",
              "radius": 30,
              "angle": 0
            },
            "timing": {
              "windup": 1,
              "active": 0.8,
              "recovery": 0.5,
              "cooldown": 0.3
            },
            "effect": {
              "damage": 17,
              "speed": 0,
              "slip": {
                "speed": 380
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "ice-slide"
            }
          }
        ]
      }
    },
    {
      "id": "ice-drop",
      "name": SurvivorZh['trial.frozen-lunch.ice-drop'].name,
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
              "radius": 48,
              "angle": 0
            },
            "timing": {
              "windup": 0.9,
              "active": 0.2,
              "recovery": 0.6,
              "cooldown": 0.3
            },
            "effect": {
              "damage": 13,
              "speed": 0,
              "sequence": {
                "count": 2,
                "phaseCount": 3
              },
              "lob": {
                "reach": 400,
                "artId": "move/ice-cube"
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "ice-drop"
            }
          }
        ]
      }
    }
  ]
});
})();
