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
// Complete assassin trial Boss definition.
SURVIVOR_DEFAULTS.gallery.bosses.push({
  "id": "assassin",
  "name": SurvivorZh['trial.assassin'].name,
  "artId": "character/assassin",
  "hp": 1600,
  "radius": 28,
  "speed": 100,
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
  "weakpoint": {
    "version": 1,
    "armorMultiplier": 0.2,
    "criticalMultiplier": 3,
    "warning": 0.15,
    "closing": 0.25,
    "artId": "effect/weakpoint-red",
    "postureChargeMultiplier": 1.5,
    "parts": [
      {
        "id": "core",
        "anchor": "weakpoint",
        "radiusScale": 1,
        "angleDegrees": 0,
        "arcDegrees": 360,
        "mode": "any",
        "duration": 2.2,
        "conditions": [
          {
            "type": "posture-break"
          }
        ]
      }
    ]
  },
  "moves": [
    {
      "id": "blade-combo",
      "name": SurvivorZh['trial.assassin.blade-combo'].name,
      "minPhase": 1,
      "weight": 1,
      "ai": {
        "minDistance": 0,
        "maxDistance": 148,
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
              "type": "sector",
              "radius": 130,
              "angle": 100
            },
            "timing": {
              "windup": 0.85,
              "active": 0.1,
              "recovery": 0.9,
              "cooldown": 0.5
            },
            "effect": {
              "damage": 12,
              "speed": 0,
              "sequence": {
                "count": 4,
                "phaseCount": 5
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "blade-combo"
            }
          }
        ]
      }
    },
    {
      "id": "shadowstep",
      "name": SurvivorZh['trial.assassin.shadowstep'].name,
      "minPhase": 1,
      "weight": 1,
      "ai": {
        "minDistance": 0,
        "maxDistance": 600,
        "angleWeight": 0,
        "phaseWeight": 2,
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
              "type": "sector",
              "radius": 110,
              "angle": 32
            },
            "timing": {
              "windup": 1.1,
              "active": 0.12,
              "recovery": 1,
              "cooldown": 0.5
            },
            "effect": {
              "damage": 18,
              "speed": 0,
              "relocate": {
                "mode": "behind",
                "distance": 72,
                "vanish": 0.35,
                "flash": 0.25
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "shadowstep"
            }
          }
        ]
      }
    },
    {
      "id": "kunai-slide",
      "name": SurvivorZh['trial.assassin.kunai-slide'].name,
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
              "type": "sector",
              "radius": 200,
              "angle": 70
            },
            "timing": {
              "windup": 0.9,
              "active": 0.5,
              "recovery": 0.7,
              "cooldown": 0.5
            },
            "effect": {
              "damage": 10,
              "speed": 0,
              "projectiles": {
                "count": 5,
                "speed": 230,
                "life": 2,
                "radius": 6,
                "artId": "move/kunai"
              },
              "slide": {
                "speed": 130
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "kunai-slide"
            }
          }
        ]
      }
    }
  ]
});
})();
