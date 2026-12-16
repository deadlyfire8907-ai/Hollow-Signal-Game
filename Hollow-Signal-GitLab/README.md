# Hollow Signal

A single-player wilderness survival and factory game for desktop browsers. You play the surviving engineer of Kestrel 6. Rebuild a workshop, follow a signal below the valley and decide what to transmit.

**Version 0.1.0 is a playable first release.** The game, fonts, art, sound synthesis and a sample factory are included. Keyboard and mouse are required for play. No account, backend, API key, package install or internet connection is needed to play the downloaded game.

## Play in one step

Unzip the project and double-click **index.html**. The separate **Hollow-Signal.html** download is the same build and works on its own. In a desktop browser, use Ctrl+O to select the file if your operating system opens HTML in another app.

- **New World** starts with an empty backpack. Choose Standard for the normal challenge or Quiet for slower needs, weaker incoming damage and no industrial raids. The seed determines terrain and natural deposits. The crash site and story landmarks have fixed coordinates.
- **Load World → Try the sample factory** creates an independent late-game save called Riverside works. Press **P** to check production, **L** to trace power and **E** to inspect a machine. The iron line consumes coal, the copper line draws ore from a chest and the grain farm uses a tank of stored water in a supply chest. Refill these as they run down. The sample runs in Quiet mode.
- **Field Manual** is available from the title or pause menu. The Journal includes the same field notes during play.

## Your first camp

1. Stand beside the orange case right of the survivor and press **E**. Press **C** and craft a stone axe and stone pick. Tools equip automatically.
2. Walk northwest to the helicopter and inspect its flight recorder. Orange diamonds indicate supplies or records. Use the map to locate other sites.
3. Hold **E** near a tree, rock or flax plant. A held left click targets a particular object. Gather at least three wood and four stone for a campfire. Place it on a clear tile in **B**. Right-click to finish.
4. Reach the river east of camp, collect river water and boil it beside a fire. Select supplies in **I** to eat, drink or treat a wound. A garden bed produces four grain and needs two new seeds for another crop. Raw fish, meat and berries gradually become compost. Preserve them by cooking.
5. Build a shelter. Resting during the day advances three hours. At night you sleep until 06:00. A full in-game day lasts 16 minutes of active play. Shelter, fire and a lined coat help in cold weather.
6. Open **T** and unlock construction. Put a workbench, furnace and anvil within a few steps of each other so you can craft without moving between them. Check the orange or red ingredient counts for what you still need.

### Controls

| Input | Action |
| --- | --- |
| WASD or arrow keys | Move |
| Shift | Sprint while moving |
| E or left click | Gather or interact. Hold for repeated gathering |
| Space | Defend yourself or hunt nearby wildlife |
| I or Tab | View inventory, use a supply or assign a shortcut |
| 1–8 | Use a hotbar item |
| C / B / T | Craft, build or research |
| R / left click | Rotate the preview or place the selected structure |
| X / left click | Enter dismantle mode and reclaim a structure |
| Right click or Esc | Cancel placement |
| M | Map. Pan by dragging, click to set a waypoint, toggle surveyed minerals |
| J | Journal, recordings and field notes |
| P / L | Production report or power overlay |
| V | Drive or park a crafted rover. Fuel is consumed while moving |
| Mouse wheel | Zoom |
| Esc | Close a panel or pause, save and export |

Menus pause the simulation. Close them to run machines. When you collapse, recover at your shelter or the wreck with your pack intact. The two final transmissions have different journal outcomes. Both allow continued building on the same map.

## From a windmill to a relay

- **First line** — Place a windmill adjacent to a sawmill, or connect them using touching drive shafts. Aim the sawmill arrow into a chest. In the mill panel load wood from your pack. Shift-click loads a stack. Each log becomes four planks. Click a chest stack to take it back.
- **Power** — Adjacent tiles on the same network share rotation or electricity. Diagonal connections do not count. Shafts and mechanical belts carry rotation. Electrical cables carry grid power. A gearbox changes the speed and torque demand of the connected group. A clutch isolates a line. The entire network stalls when demand exceeds supply and available battery discharge. Wind varies and solar output drops at night.
- **Transport** — Source arrows point toward receiving tiles. Belts carry one item at a time. Orient a splitter so its second lane goes to the right. A filter accepts one chosen item. Mergers accept side input. A full output buffer stops production. Chests only push goods when their outlet is enabled. Storage and fuel are finite.
- **Metalwork** — Use a drill on an intact iron seam, followed by a belt, crusher, furnace set to iron concentrate, press and chest. Supply wood, coal or charcoal to the furnace. A thermal furnace breaks the shaft connection, so power both sides. Later an arc furnace can replace fuel with electricity.
- **Food and water** — Place a pump in water, then route oriented fluid pipes to a purifier. Give the pump and purifier mechanical power separately. Feed clean water into a farm, grain into a crusher set to flour and flour into a bread oven. A tank or chest can buffer the line. Coal and river water also run the steam engine.
- **Electronics** — Use copper ingots for wire. Find tin in rocky regions and quartz underground. Machine programs can produce circuits, power cells, components and logic cores. Set a pair of powered drone ports to the same channel with one sending and one receiving. The receiver's outlet arrow unloads to a neighboring tile.
- **Exploration** — The first adit lies west and south of the crash. Reach a cave or bunker entrance and choose to go underground. Use the ladder at the entrance to return. A steel pick unlocks manual quartz and crude oil harvesting. Oil occurs in distant marshes and mineral regions. Surveyed deposits appear on **M → Minerals**.
- **Endgame** — Recover at least six of ten records, manufacture research kits and complete advanced engineering. Build a signal lab to make cores. Supply the long-range relay with 30 kW plus all other loads on its network, then inspect it. The transmission choice is saved immediately. Export first if you want to explore both outcomes.

## Saves and privacy

The game stores separate local saves for each expedition in browser local storage. It saves on creation, every 30 seconds of active play, on backgrounding or page exit, on recovery and on a normal return to title. Use **Esc → Save world** for a manual checkpoint. The game does not simulate elapsed time while closed.

Use **Esc → Export save** to keep a portable JSON file. Use **Load World → Import save** on another device or on the hosted site. Imports create a new slot. The sample is also in `examples/Riverside-works.json`. Storage is specific to a browser profile and origin. Browsers can treat local files differently, so export a backup before renaming or moving the file, switching to the public site, clearing site data or ending private browsing. In case of a quota warning, export a copy before removing old saves.

A shared URL gives each friend an independent playthrough. There is no multiplayer, shared cloud save, user tracking or game server. Optional read-aloud uses browser speech synthesis. Voice availability, pronunciation and offline support depend on installed browser and system voices.

## Publish on GitLab Pages without installing anything

The two files at the project root named **index.html** and **.gitlab-ci.yml** are enough for a static deployment. The HTML contains all game assets, scripts and font license notices. Keep the leading dot in the YAML filename.

1. Sign in to [GitLab.com](https://gitlab.com/projects/new). Choose **Create blank project**, choose a namespace and a project name such as `hollow-signal`, initialize with a README and create the project. A public project is simplest if the repository may also be public. A private project can still allow public Pages when account or group settings permit it. See [project creation](https://docs.gitlab.com/user/project/).
2. Extract the ZIP on your computer. In GitLab open the project repository, choose **Code → Open in Web IDE**, or press **.** on the repository page. In Explorer right-click the repository root, select **Upload** and select both files above. Upload the two loose files at the top level. No wrapper directory is needed. On Windows, enable **View → Show → Hidden items** if necessary. See the [Web IDE upload guide](https://docs.gitlab.com/user/project/web_ide/#upload-a-file).
3. In Source Control enter a commit message such as “Publish Hollow Signal” and commit to the default branch, usually `main`. If direct commits are restricted, commit on a branch and merge it into the default branch. You can also upload the files one by one with the [web editor](https://docs.gitlab.com/user/project/repository/web_editor/#upload-a-file). Upload the HTML first in that case.
4. Open **Build → Pipelines**. Wait for the `deploy-pages` job and Pages deployment to finish. The included job uses [GitLab's Pages configuration](https://docs.gitlab.com/ci/yaml/#pages) to publish `public/index.html`. A working GitLab runner and available CI allowance are required. GitLab may require account verification to use hosted runners.
5. Open **Deploy → Pages** and copy the URL GitLab displays. It may use a unique subdomain or a project path. Test it in a private window while signed out. If prompted to sign in, go to **Settings → General → Visibility, project features, permissions** and check Pages access. Choose **Everyone** for a private project or **Everyone With Access** for a public project, if available. See [Pages access control](https://docs.gitlab.com/user/project/pages/pages_access_control/) and [Pages domains](https://docs.gitlab.com/user/project/pages/#unique-domains).
6. Send the working Pages URL to friends. To update the quick deployment later, replace the standalone `index.html` and commit again.

If using the full source project, put its contents at the repository root with the same CI file. When `tools/build.cjs` is present, CI runs the simulation tests and rebuilds the site from source before publishing. For a two-file deployment, it publishes the supplied standalone HTML. Both modes support a GitLab project subdirectory.

## Local developer checks

Playing only requires opening `index.html`. For source changes or automated tests use Node.js 22 or newer and run these commands from the extracted project root. No runtime packages are required.

```sh
node --test tests/check.cjs
node tools/build.cjs
node tools/serve.cjs public
```

Open [the local subdirectory test](http://127.0.0.1:4173/hollow-signal/). The server binds only to loopback. Stop it with Ctrl+C. Set the `PORT` environment variable to change ports. To inspect source before bundling, run `node tools/serve.cjs` and open [shell.html](http://127.0.0.1:4173/hollow-signal/shell.html) through that server. Use the standalone HTML for file-based play.

- `node tools/example.cjs` regenerates the sample JSON and its bundled script, including a production check. Then rebuild.
- `node tests/benchmark.cjs` times 600 simulated factory ticks with 960 structures on 160 independent networks. It measures simulation time only.
- The optional UI suite uses Playwright and installed Chrome. With the server running, run `npm install --no-save --package-lock=false playwright`, then `node tests/browser.cjs`. An optional first argument overrides the URL. Set `SHOTS` to an existing directory for screenshots. Tests use a new temporary browser profile.
- For a quick manual check, salvage the case, make two tools, save, reload and verify the case remains empty. Try the factory and confirm the production counters increase after closing panels.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Generated, fully self-contained production build |
| `shell.html` and `style.css` | Editable document and interface styles |
| `assets/` and `ART.md` | Local artwork, fonts, licenses and generation notes |
| `src/world.js` | Seed hashing, noise, chunk cache, resources and landmarks |
| `src/catalog.js` | Items, recipes, building definitions and research prerequisites |
| `src/game.js` | Serializable expedition state, survival, interactions, enemies and progression |
| `src/factory.js` | Fixed-step power, storage, production, transport and logistics |
| `src/render.js` and `src/audio.js` | Canvas sprites, terrain, lighting, animation and procedural sound |
| `src/interface.js` and `src/main.js` | Menus, map, controls, browser storage and application loop |
| `src/example.js` and `examples/` | Reproducible factory save |
| `tools/` and `tests/` | Build scripts, preview server and checks |
| `.gitlab-ci.yml` | Default-branch deployment |

The simulation runs independently of the DOM and reports events to the presentation layer. Terrain uses seeded 16 × 16 chunks with a bounded cache. Changes are saved separately. Factory networks are rebuilt on topology changes, with five simulation ticks per active second. A future co-op version would still need an authoritative server, action validation, synchronized time and random events, network replication and conflict handling.

## Scope of this release

The current game contains six eras, 13 research nodes, 59 construction entries, 48 recipes, ten records and two transmission outcomes. The production paths are intentionally compact. Fluids move as units along oriented pipes. Factories use aggregate torque and electrical limits. The rover is a fueled travel upgrade. Caves and bunkers share an underground layer. Logs have optional synthesized narration. Combat uses abstract close-range actions and defensive pulses. The player retains the pack on recovery. There is no online co-op, touch control scheme or recorded voice cast.

Testing covers the core simulation, a scripted browser run through a late-game save, saving and importing, recovery, UI and hosting under a project path. Full-length balance, other browser engines, very large persistent saves and a hosted GitLab pipeline need additional testing. A live Pages site requires your GitLab account and publication decision.
