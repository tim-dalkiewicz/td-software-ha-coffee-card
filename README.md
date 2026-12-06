# TD - Coffee Card

![Coverage](docs/images/coverage.svg)

A Lovelace card for Home Connect coffee machines (Siemens, Bosch, Neff) in Home Assistant.
It shows the machine's state and starts **favorite drinks with a single tap**.

![TD - Coffee Card – states ready, brewing, off](docs/images/card-preview.png)

<sub>Preview with demo data (`demo/index.html`, German UI). In Home Assistant the card follows your language, theme fonts, colors and icons.</sub>

## What the card does

The official Home Assistant **Home Connect** integration exposes a coffee machine as many separate
entities (sensors, switches, selects). To brew a drink you first select a program and then press
"Start" separately. This card brings everything together in one view:

- **One-tap favorites:** set up your favorite drinks once – e.g. "Café Crema, strong, 150 ml".
  One tap on the button and the machine brews. Optionally with a confirmation prompt.
- **State at a glance:**

  | Machine state      | What the card shows                                                          |
  | ------------------ | ---------------------------------------------------------------------------- |
  | Off / standby      | Only the **Turn on** button                                                  |
  | Warming up/rinsing | Favorites visible but greyed out; progress bar if the machine reports one    |
  | Ready              | Favorites enabled                                                            |
  | Brewing            | Drink name, progress bar and **Stop**                                        |
  | Not ready          | Favorites locked, with the reason (e.g. "Water tank empty", "Remote start…") |
  | Unavailable        | A notice, no controls                                                        |

  While the machine is on and not brewing, a ⏻ icon in the top right corner **turns it off**.

- **Machine notices:** water tank empty, bean container empty, drip tray full, keep milk tank cool,
  descaling / cleaning / calc'nClean due or overdue. Notices the machine wants confirmed (e.g. "Keep milk
  tank cool") add "Please confirm on the machine or in the Home Connect app" – Home Assistant itself
  cannot confirm them.
  **Important:** Home Assistant creates these notice sensors _disabled_. Enable them under
  _Settings → Devices & services → Home Connect → your coffee machine → Entities_ so the card can show them.
- **Auto-discovery:** you only pick the coffee machine. The card finds all of its entities by itself –
  whatever they are called in your installation.
- **Only drinks your machine supports:** if the machine reports its programs, unsupported favorites are
  locked and marked "not supported".
- **Errors are shown**, e.g. when the machine rejects a start – nothing fails silently.
- **English and German**, following your Home Assistant language setting.

## Tested devices

Tested and working with:

| Brand   | Machine           | Model         |
| ------- | ----------------- | ------------- |
| Siemens | EQ.9 plus connect | TI957FX1DE/10 |

Other Home Connect coffee machines should work as well, since the card relies only on the official
integration. If you have tested another machine, please send a device report (see [CONTRIBUTING.md](CONTRIBUTING.md)).

## Requirements

- Home Assistant **2025.3** or newer.
- The official **Home Connect** integration is set up and your coffee machine shows up as a device.
- **Remote start** is allowed on the machine or in the Home Connect app – otherwise Home Assistant cannot
  start drinks.

## Installation

### Option A: HACS (recommended)

1. Open **HACS** in Home Assistant.
2. Top right **⋮ → Custom repositories**.
3. Enter `https://github.com/tim-dalkiewicz/td-software-ha-coffee-card`, choose type **Dashboard**, click **Add**.
4. Search HACS for **TD - Coffee Card** and click **Download**.
5. Reload the browser (if needed clear the cache, or in the companion app use "Reset frontend cache").

HACS registers the resource automatically.

### Option B: manual

1. Download `td-software-coffee-card.js` from the [latest release](https://github.com/tim-dalkiewicz/td-software-ha-coffee-card/releases/latest)
   (or build it yourself, see [CONTRIBUTING.md](CONTRIBUTING.md)).
2. Copy the file to **`/config/www/td-software-coffee-card.js`**
   (e.g. with the "File editor" or "Samba share" add-on, or via SSH). If the `www` folder does not exist
   yet, create it and restart Home Assistant once.
3. **Settings → Dashboards → ⋮ (top right) → Resources → Add resource**
   - URL: `/local/td-software-coffee-card.js`
   - Resource type: **JavaScript module**

   (If "Resources" is not shown, enable **Advanced mode** in your user profile.)

4. Reload the browser.

When updating, replace the file and append e.g. `?v=2` to the resource URL so the browser loads the new version.

### Add the card

1. Open a dashboard → **Edit** → **Add card**.
2. Choose **TD - Coffee Card**.
3. Select your device under **Coffee machine**.
4. Under **Favorites** click **Add favorite**, choose the drink and its settings – done.

## Settings

Everything can be configured in the visual editor, or alternatively in YAML.

### Card

| Setting                             | YAML        | Required | Description                                                                                   |
| ----------------------------------- | ----------- | -------- | --------------------------------------------------------------------------------------------- |
| Coffee machine                      | `device_id` | yes      | The Home Connect device. All entities are discovered from it.                                 |
| Name                                | `name`      | no       | Card title. Default: the device name.                                                         |
| Ask for confirmation before brewing | `confirm`   | no       | `true` = every favorite asks "Brew … now?" before starting. Default: `false` (one tap brews). |
| Favorites                           | `favorites` | no       | List of your drink buttons (see below). Reorder them in the editor with ▲/▼.                  |
| Entity overrides                    | `entities`  | no       | Only needed if auto-discovery misses something (see below). YAML only.                        |

### Favorite

| Setting              | YAML      | Description                                                                         |
| -------------------- | --------- | ----------------------------------------------------------------------------------- |
| Name                 | `name`    | Button label, free text.                                                            |
| Drink                | `program` | The machine program. In the editor a dropdown with the drinks your machine reports. |
| Icon                 | `icon`    | Any MDI icon, e.g. `mdi:coffee`. Default: `mdi:coffee`.                             |
| Ask for confirmation | `confirm` | Confirmation prompt for this favorite only – even if it is off for the card.        |
| Drink options        | `options` | Depending on the drink (see next table). Empty fields = the machine's default.      |

### Drink options

Which options are offered depends on the drink (e.g. hot water has no strength, milk froth no temperature).

| Option in the editor | YAML key in `options`                                            | Values                                    |
| -------------------- | ---------------------------------------------------------------- | ----------------------------------------- |
| Strength             | `consumer_products_coffee_maker_option_bean_amount`              | very mild … triple shot+, ground coffee   |
| Amount (ml)          | `consumer_products_coffee_maker_option_fill_quantity`            | number in ml                              |
| Temperature          | `consumer_products_coffee_maker_option_coffee_temperature`       | 88 °C … 98 °C                             |
| Bean container       | `consumer_products_coffee_maker_option_bean_container_selection` | left / right (machines with two hoppers)  |
| Flow rate            | `consumer_products_coffee_maker_option_flow_rate`                | normal, intense, intense+                 |
| Two cups             | `consumer_products_coffee_maker_option_multiple_beverages`       | on / off                                  |
| Coffee/milk ratio    | `consumer_products_coffee_maker_option_coffee_milk_ratio`        | 10 % … 90 %                               |
| Water temperature    | `consumer_products_coffee_maker_option_hot_water_temperature`    | white/green/black tea, 50 °C … 97 °C, max |

If your machine is on and the same drink is currently selected on it, the editor shows the machine's
exact value ranges; otherwise it shows the general ranges of the Home Connect API. If the machine rejects
a value, the card reports the error when you start the drink.

### Example (YAML)

```yaml
type: custom:td-software-coffee-card
device_id: 0123456789abcdef0123456789abcdef
name: Coffee machine
confirm: false
favorites:
  - name: Café Crema
    program: consumer_products_coffee_maker_program_beverage_coffee
    icon: mdi:coffee
    options:
      consumer_products_coffee_maker_option_bean_amount: consumer_products_coffee_maker_enum_type_bean_amount_strong
      consumer_products_coffee_maker_option_fill_quantity: 150
  - name: Espresso
    program: consumer_products_coffee_maker_program_beverage_espresso
    icon: mdi:coffee-outline
  - name: Cappuccino
    program: consumer_products_coffee_maker_program_beverage_cappuccino
    confirm: true
```

> **Note:** "Café Crema" is called `beverage_coffee` in the Home Connect API. Program and option values
> are exactly those of the HA action
> [`home_connect.set_program_and_options`](https://www.home-assistant.io/actions/home_connect.set_program_and_options/).

### Entity overrides

Only if auto-discovery misses something:

```yaml
entities:
  operation_state: sensor.coffee_machine_operation_state
  power: switch.coffee_machine_power
  remote_start: binary_sensor.coffee_machine_remote_start
```

Available roles: `operation_state`, `power`, `active_program`, `selected_program`, `program_progress`,
`remote_start`, `stop_program`, `fill_quantity`, `bean_amount`, `coffee_temperature`, `bean_container`,
`flow_rate`, `coffee_milk_ratio`, `hot_water_temperature`.

## Troubleshooting

| Problem                                                          | Solution                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Custom element doesn't exist: td-software-coffee-card"          | Resource missing or browser cache outdated → check the resource, hard-reload the page.                                                                                                                                                                                                                     |
| "No Home Connect entities found for this device."                | Wrong device selected, or the Home Connect integration is not set up.                                                                                                                                                                                                                                      |
| Favorites stay locked: "Remote start is disabled on the machine" | Enable remote start on the machine or in the Home Connect app.                                                                                                                                                                                                                                             |
| No notices (e.g. water tank empty) are shown                     | The notice sensors are disabled by default in Home Assistant → enable them on the device under _Entities_.                                                                                                                                                                                                 |
| "The machine cannot be switched on right now …"                  | The machine is waiting for a confirmation on the machine or in the Home Connect app, or is still rinsing → confirm there, or wait. After switching off, the machine may ask to keep the milk tank cool; Home Connect does not report this prompt to Home Assistant, so the card cannot show it in advance. |
| "Start failed: …"                                                | The machine rejected the command (e.g. an option is not allowed). Set up the favorite with fewer options.                                                                                                                                                                                                  |

## Contributing

Bug reports, ideas, reports about other coffee machines and pull requests are welcome – see
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
