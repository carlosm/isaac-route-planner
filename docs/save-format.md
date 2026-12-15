# Save format (`persistentgamedata*.dat`)

Read-only. Verified with real Repentance and Repentance+ saves.

## Where it is
| Platform | Path |
|---|---|
| Steam (Windows) | `C:\Program Files (x86)\Steam\userdata\<id>\250900\remote\rep+persistentgamedata{1,2,3}.dat` (Repentance: `rep_…`) |
| Without Steam Cloud | `Documents\My Games\Binding of Isaac Repentance+\persistentgamedata{1,2,3}.dat` |
| Linux / Steam Deck | `~/.local/share/Steam/userdata/<id>/250900/remote/` |

The trailing number is the save slot. Isaac only writes to disk when it saves or exits: with the game open, the file can be behind.

## Layout
| Bytes | Content |
|---|---|
| 0–15 | ASCII header: `ISAACNGSAVE09R  ` (Repentance) · `ISAACNGSAVE10R  ` (Repentance+) |
| 16–19 | Unknown |
| 20… | Chunks |
| last 4 | Checksum (a CRC32 variant, see the editor credited below). Not needed for reading. |

Each chunk: `type (u32 LE)` + `size (u32, NOT reliable)` + `entry count (u32)` + data.
Advance by `count × entry size`; the "size" field is sometimes `count × 4` even for 1-byte entries.

| Type | Content | Entry | Rep | Rep+ |
|---|---|---|---|---|
| 1 | Achievements (index = id; 0 unused) | 1 byte | 638 | 642 |
| 2 | Counters (includes completion marks) | u32 | 496 | 523 |
| 3 | Per-level counters | u32 | 14 | 14 |
| 4 | Items picked up (index = id) | 1 byte | 733 | 733 |
| 5 | Minibosses | 1 byte | 7 | 7 |
| 6 | Bosses | 1 byte | 104 | 104 |
| 7 | Challenges (index = number) | 1 byte | 46 | 46 |
| 8 | Cutscenes | u32 | 27 | 27 |
| 9 | Settings | u32 | 2 | 2 |
| 10 | Special seeds | 1 byte | 80 | 81 |
| 11 | Bestiary | own format | — | — (not read yet) |

## Completion marks (chunk 2)
Counter index for character `c` (internal order 0–33) and mark `m`
(order: Heart, Isaac, Satan, Boss Rush, ???, Lamb, Mega Satan, **Greed, Hush**, Delirium, Mother, Beast):

- `c < 14`: `27 + c + 14·m + extra[m]`, with extra = `[0,0,0,0,0,0,5,5,5,20,256,276]`
- `c = 14` (The Forgotten): `203 + m + extra[m]`, with extra = `[0,…,0,1,224,257]`
- `c ≥ 15`: `199 + c + 19·m + extra[m]`, with extra = `[0,…,0,19,34,49]`

Implemented in `src/data/characters.ts` (`markCounterIndex`).

Values: `0` none, `1` Normal (for Greed: Greed), `2` Hard (Repentance), `3` Hard earned in Repentance+ (probably Normal|Hard bits). The app treats `>= 2` as Hard.

## Other data
- Tainted characters: achievements 474 ("The Broken", T. Isaac) to 490 ("The Deserter", T. Jacob).
- Regular characters: Magdalene 1, Cain 2, Judas 3, ??? 32, Eve 42, Samson 67, Azazel 79, Lazarus 80, Eden 81, The Lost 82, Lilith 199, Keeper 251, Apollyon 340, The Forgotten 390, Bethany 404, Jacob & Esau 405.
- Item ids that do not exist: 43, 59, 61, 235, 587, 613, 620, 630, 648, 656, 662, 666, 718. Real total: 719.
- Achievements 638–641 (Repentance+): Play Online, Win Online, Win Online Daily, Item Descriptions.

## Credits
Mark offsets, achievement and item names and the checksum: [isaac-save-edit-script](https://github.com/jamesthejellyfish/isaac-save-edit-script) (MIT, © 2023 jamesthejellyfish), itself based on the Afterbirth save editor. This project only reads saves; the Greed/Hush order and the Repentance+ value 3 were verified with real saves.
