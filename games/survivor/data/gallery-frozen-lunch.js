// Frozen lunchbox and steam vent trial Boss definition.
SURVIVOR_DEFAULTS.gallery.bosses.push({
  "id": "frozen-lunch",
  "name": "忘記蒸的便當",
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
      "name": "從走廊滑過來",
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
      "name": "冰塊掉滿地",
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
