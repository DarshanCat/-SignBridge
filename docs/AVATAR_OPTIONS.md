# Realistic avatar options (Phase B, report only)

Date 2026-11-11. **Nothing was downloaded or added to the project**: no 3D model, texture or animation. Everything below comes from the vendors' pages, the GitHub API (file names and sizes only), the current avatar file and the project code. One side effect to disclose: while I tried to read a Rocketbox document, the fetch tool saved a 7.4 MB PDF (a picture contact sheet, not a 3D asset) in this session's tool-results folder; it is outside the repository and I did not use it. No clip is signer reviewed; nothing here changes a model or an evaluation.

The brief asked for a realistic humanoid. The avatar now is an anime character (pixiv's `VRM1_Constraint_Twist_Sample`), so this is a change of look, and I assumed "realistic" means a realistic looking human, not anime. Say so if you meant something else.

## Candidates ruled out first

| Candidate | Why not |
|---|---|
| Ready Player Me | **Shut down on 31 January 2026** after Netflix bought it (announced 19 December 2025); the creator, PlayerZero and the developer APIs went offline and avatars cannot be exported ([Genies](https://genies.com/blog/ready-player-me-shutdown), [Avatar SDK](https://avatarsdk.com/blog/2026/08/31/avatar-platforms-2026-whos-alive-whos-gone/); both are competitors, but several news sites agree on the facts) |
| Mixamo characters (Adobe) | Free, and a character is already in use here (`signer.glb`), but the terms bar redistributing character or animation raw files as a standalone asset ([Adobe community FAQ excerpts](https://community.adobe.com/t5/mixamo-discussions/mixamo-faq-licensing-royalties-ownership-eula-and-tos/m-p/13234775), [summary](https://licenseorg.com/guide/3d-assets/mixamo)). A public GitHub repository, and arguably a public web folder, would do exactly that. It stays git-ignored. The current file also has no morph targets and no textures (checked: both meshes have 0 targets, 0 images) |
| SMPL-X and similar body models | Non commercial research licences and they cannot be redistributed with the project |
| Paid marketplace characters (for example a realistic male with 52 ARKit morphs on RenderHub) | Extended licences that restrict redistribution; not usable in a public repository |
| A free realistic VRM | Searched; none found. The free VRMs are anime style; ARKit ready VRMs exist but are stylized ([VIVERSE](https://news.viverse.com/post/vrm-models-explained)) |

## Option 1: Microsoft Rocketbox (MIT) **recommended**

| Question | Answer |
|---|---|
| Licence | **MIT** since the 2020 relicensing, 115 rigged avatars (adults, children, professions) ([repository](https://github.com/microsoft/Microsoft-Rocketbox)). MIT allows a public GitHub repository, a Vercel deployment and use in a paper figure, with the copyright and licence notice kept; the authors ask that research cite Gonzalez-Franco et al. 2020, DOI 10.3389/frvir.2020.561558. The repository is archived (read only, last push October 2022), which does not change the licence |
| Skeleton | Body: 53 to 56 bones (the paper gives both numbers) and 28 facial bones ([paper](https://www.frontiersin.org/journals/virtual-reality/articles/10.3389/frvir.2020.561558/full)). Shoulder, spine and neck bones are part of a human skeleton, which the paper describes as following "crudely" the human skeletal structure. **Finger joints: not stated in anything I could read.** Skeletons of this family (3ds Max Biped, bones named like `Bip01 L Finger01`) normally have three joints per finger; that is a guess to check on the first file |
| Face | Originally facial **bones** (28) with 23 expressions and 15 phonemes set up per character; the README adds blendshapes: 15 visemes, 48 FACS and 30 for the Vive tracker (February 2022) and **ARKit compatible blendshapes (June 2022)**. Which avatars carry which set is not stated, so the exact blink, brow and mouth shapes of a chosen avatar have to be read from its facial file |
| File size | Per avatar on GitHub: body FBX 609,152 bytes, facial FBX 2,226,864 bytes; textures are uncompressed 2048 x 2048 TGA, 12,582,956 bytes each (head and body colour, normal, specular, wrinkle normal; opacity 16,777,260). That is about 92 MB of raw textures per avatar, so textures **must be converted** to JPEG or WebP (and probably 1024 for the secondary maps). My estimate for a web ready GLB: about 4 to 8 MB with 2048 colour maps, 2 to 4 MB with 1024 maps. An estimate, to be measured in Phase C. Meshes are low poly: the paper gives 10,000 (hi), 5,000, 2,500 and 500 (ultra low) triangles |
| Load time | Transfer only, from size times 8 over the link: 4 to 8 MB takes 6.4 to 12.8 s at 5 Mbit/s, 1.6 to 3.2 s at 20 Mbit/s, 0.3 to 0.6 s at 100 Mbit/s (the current 10.8 MB VRM: 17.2, 4.3 and 0.9 s). Parsing and texture decoding are extra and not measured |
| Retargeting our 262 clips | Two routes. **1a, GLB:** convert FBX to GLB with Blender (already installed, `tools/avatar/convert_fbx.py` exists for the Mixamo file), add a `Bip01` to slot name table next to `vrmRig.ts`, and wire the landmark retargeter, which today runs only on the VRM component, to the new rig through a `HumanoidLike` adapter (`measureAnatomy` needs shoulders, elbows, wrists, neck, head, hips and optional eyes) and a mouth position taken from a facial bone instead of the VRM mouth morph. The solver itself (two bone IK, wrist from the palm, per joint finger directions with limits, collision) is avatar independent. **1b, VRM wrapper:** assign the humanoid in the VRM add on for Blender and map the facial shapes to VRM expressions (blink, aa, ih, ou, ee, oh), after which the existing VRM code, retargeter and tests apply unchanged. 1b is less code but depends on the add on working with the installed Blender and on the facial shapes existing; I would decide after looking at the first file |
| Risks | Finger joints and the facial shape list are unverified; textures need conversion; formal clothing may hide the wrists (pick a short sleeved avatar; a contact sheet is [Docs/AvatarsSample.jpg](https://github.com/microsoft/Microsoft-Rocketbox/blob/master/Docs/AvatarsSample.jpg), which you can look at to choose, I have not fetched it); no signer has judged how natural the faces look when still |

## Option 2: MakeHuman or MPFB character (CC0 output)

| Question | Answer |
|---|---|
| Licence | MakeHuman states that exported models are **CC0** and may be used in closed or open projects; since September 2020 the base mesh, targets and proxies are graphical assets under CC0; MPFB (the Blender add on) says there are in practice no restrictions on output ([MakeHuman licence](https://static.makehumancommunity.org/about/license.html), [FAQ](https://static.makehumancommunity.org/oldsite/faq/can_i_sell_models_created_with_makehuman.html)). One source says the grant holds for the official unmodified build; read the current `LICENSE.md` before relying on it. Public repository, Vercel and paper figure: yes |
| Skeleton | MPFB offers a "default" rig, a "game engine" rig and others, and rigs with face bones; the default rig is called cumbersome in external applications ([MPFB export page](https://static.makehumancommunity.org/mpfb/docs/exporting.html)). **Finger joint counts and bone names are not in the pages I found**, so I cannot confirm three joints per finger |
| Face | Face bones with emotions as poses; **no ARKit shape keys found** in any documentation I could reach, so blink, brow and mouth shapes are unconfirmed |
| File size | Not documented; a generated character exported to glTF is typically a few MB; my estimate 2 to 6 MB (unverified) |
| Load time | 3.2 to 9.6 s at 5 Mbit/s, 0.8 to 2.4 s at 20 Mbit/s, 0.2 to 0.5 s at 100 Mbit/s for that estimate |
| Retargeting | glTF export with a Mixamo or Unreal style naming would work with route 1a (a name table and the `HumanoidLike` adapter) |
| Risks | The least verified option: finger rig and face shapes unknown; realism is moderate (dated skin and hair); many manual steps in Blender. Its advantage is the cleanest licence and full control of the look |

## Option 3: keep the current VRM (anime), the baseline

| Question | Answer |
|---|---|
| Licence | The file's own metadata: pixiv Inc., `avatarPermission everyone`, `commercialUsage corporation`, `allowRedistribution true`, `allowModificationRedistribution`, credit unnecessary; the licence page ([vrm.dev](https://vrm.dev/licenses/1.0/)) still has to be checked before release |
| Skeleton | 54 humanoid bones with three joints per finger, shoulders and spine; verified by the code that drives it |
| Face | VRM expressions aa, ih, ou, ee, oh, blink, blinkLeft, blinkRight, happy, angry, sad, relaxed, surprised, look up, down, left, right. No ARKit shapes, no eyebrow shapes |
| File size and load | 10,776,032 bytes; served locally in 0.22 to 0.36 s once warm (2.5 s cold); 17.2 s at 5 Mbit/s, 4.3 s at 20 Mbit/s |
| Retargeting | Already done and tested (`retarget.ts`, `vrmRig.ts`) |
| Risks | Not realistic: this option does not meet the goal; it is the safe fallback and the file for comparison |

## Side by side

| | Rocketbox (1) | MPFB, MakeHuman (2) | VRM sample (3, now) |
|---|---|---|---|
| Realism | realistic, low poly | moderate | anime |
| Licence for repo, Vercel, paper | MIT, yes (keep notice) | CC0, yes (check LICENSE.md) | VRM licence, yes (check page) |
| Three joints per finger | likely, unverified | unknown | yes |
| Face shapes | bones and blendshapes (ARKit, FACS, visemes), per avatar unverified | bones, no ARKit found | VRM expressions only |
| Size after conversion | about 2 to 8 MB (estimate) | about 2 to 6 MB (estimate) | 10.8 MB |
| Work to retarget | medium (1a) or low (1b) | medium | none |
| Evidence level | good | weak | complete |

## Recommendation

**Option 1, Microsoft Rocketbox**, one adult avatar with short sleeves chosen from the contact sheet, converted to a web GLB (route 1a) or wrapped as a VRM (route 1b). It is the only candidate that is both realistic and clearly licensed for a public repository, a deployment and a paper, and it has facial blendshapes for blinking. Option 2 is the fallback if Rocketbox's files turn out not to have usable fingers or face shapes.

## What I would verify first in Phase C (after your approval)

1. Open the one chosen avatar's FBX files in Blender and list the skeleton: three joints per finger, wrist, elbow, shoulder, spine and neck bones, and the blendshape names (blink, brows, mouth).
2. Measure converted file sizes and the real load time in Chrome before committing to texture sizes.
3. Check the pre commit hook against the asset path (frontend/public is not git-ignored the way `frontend/public/avatar/` is; I will ask you before anything is staged).

## What I need from you

1. Approve Option 1 (or choose another), and tell me which avatar you want after looking at the contact sheet, or let me pick a short sleeved adult; the files would be fetched from the MIT licensed repository, one avatar only (about 3 MB of FBX plus its textures, about 92 MB raw before conversion).
2. Confirm that "realistic" means a realistic looking human.
3. Decide whether the converted avatar goes into git (MIT allows it; it would be a few MB) or stays git ignored like the current ones.
