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
// Rolling eye cube trial Boss definition.
SURVIVOR_DEFAULTS.gallery.bosses.push({
  "id": "eye-cube",
  "name": SurvivorZh['trial.eye-cube'].name,
  "artId": "character/eye-cube",
  "hp": 1900,
  "radius": 28,
  "speed": 0,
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
        "angleDegrees": 0,
        "arcDegrees": 150,
        "mode": "any",
        "duration": 0.9,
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
      "id": "cube-roll",
      "name": SurvivorZh['trial.eye-cube.cube-roll'].name,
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
              "radius": 34,
              "angle": 0
            },
            "timing": {
              "windup": 0.6,
              "active": 0.24,
              "recovery": 0.35,
              "cooldown": 0.2
            },
            "effect": {
              "damage": 14,
              "speed": 0,
              "sequence": {
                "count": 3,
                "phaseCount": 5
              },
              "roll": {
                "cell": 64
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "cube-roll"
            }
          }
        ]
      }
    },
    {
      "id": "eye-laser",
      "name": SurvivorZh['trial.eye-cube.eye-laser'].name,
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
              "type": "line",
              "radius": 14,
              "angle": 0
            },
            "timing": {
              "windup": 1.15,
              "active": 0.35,
              "recovery": 0.6,
              "cooldown": 0.3
            },
            "effect": {
              "damage": 18,
              "speed": 0,
              "laser": {
                "preview": 2
              },
              "expose": {
                "seconds": 1
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "eye-laser"
            }
          }
        ]
      }
    }
  ]
});
})();
