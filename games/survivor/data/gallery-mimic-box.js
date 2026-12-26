(function initSurvivorFile() {
  if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor')) {
    globalThis.resumeSurvivor = initSurvivorFile;
    document.write('<script src="startup.js"><\/script>');
    return;
  }
// Confiscation box mimic trial Boss definition.
SURVIVOR_DEFAULTS.gallery.bosses.push({
  "id": "mimic-box",
  "name": SurvivorZh['trial.mimic-box'].name,
  "artId": "character/mimic-box",
  "hp": 2400,
  "radius": 30,
  "speed": 40,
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
    "criticalMultiplier": 3.5,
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
        "duration": 1.1,
        "conditions": [
          {
            "type": "after-move",
            "moveId": "box-leap"
          }
        ]
      }
    ]
  },
  "moves": [
    {
      "id": "coin-burst",
      "name": SurvivorZh['trial.mimic-box.coin-burst'].name,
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
              "angle": 360
            },
            "timing": {
              "windup": 0.9,
              "active": 0.15,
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
              "projectiles": {
                "count": 22,
                "speed": 200,
                "life": 3,
                "radius": 7,
                "artId": "move/coin",
                "gap": 70
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "coin-burst"
            }
          }
        ]
      }
    },
    {
      "id": "box-leap",
      "name": SurvivorZh['trial.mimic-box.box-leap'].name,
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
              "radius": 62,
              "angle": 0
            },
            "timing": {
              "windup": 0.6,
              "active": 0.4,
              "recovery": 1.5,
              "cooldown": 0.4
            },
            "effect": {
              "damage": 20,
              "speed": 0,
              "sequence": {
                "count": 2,
                "phaseCount": 2
              },
              "leap": {
                "reach": 260
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "box-leap"
            }
          }
        ]
      }
    }
  ]
});
})();
