(function initSurvivorFile() {
  if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor')) {
    globalThis.resumeSurvivor = initSurvivorFile;
    document.write('<script src="startup.js"><\/script>');
    return;
  }
// Charging mask trial Boss definition.
SURVIVOR_DEFAULTS.gallery.bosses.push({
  "id": "mask-statue",
  "name": SurvivorZh['trial.mask-statue'].name,
  "artId": "character/mask-statue",
  "hp": 1700,
  "radius": 30,
  "speed": 105,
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
    "armorMultiplier": 0.15,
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
      "id": "mask-rush",
      "name": SurvivorZh['trial.mask-statue.mask-rush'].name,
      "minPhase": 1,
      "weight": 1,
      "ai": {
        "minDistance": 0,
        "maxDistance": 600,
        "angleWeight": 0,
        "phaseWeight": 1,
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
              "active": 0.6,
              "recovery": 0.8,
              "cooldown": 0.4
            },
            "effect": {
              "damage": 20,
              "speed": 0,
              "rush": {
                "speed": 420
              }
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "mask-rush"
            }
          }
        ]
      }
    },
    {
      "id": "mask-hug",
      "name": SurvivorZh['trial.mask-statue.mask-hug'].name,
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
              "angle": 110
            },
            "timing": {
              "windup": 0.85,
              "active": 0.15,
              "recovery": 0.8,
              "cooldown": 0.4
            },
            "effect": {
              "damage": 14,
              "speed": 0
            },
            "feedback": {
              "level": "medium",
              "warning": "ground",
              "pose": "mask-hug"
            }
          }
        ]
      }
    }
  ]
});
})();
