(function initSurvivorFile() {
  if (globalThis.document?.readyState === 'loading' && !globalThis.MGI18N?.has('survivor')) {
    globalThis.resumeSurvivor = initSurvivorFile;
    document.write('<script src="startup.js"><\/script>');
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
