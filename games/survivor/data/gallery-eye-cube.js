(function initSurvivorFile() {
  if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor')) {
    globalThis.resumeSurvivor = initSurvivorFile;
    document.write('<script src="startup.js"><\/script>');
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
