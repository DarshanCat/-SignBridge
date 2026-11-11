/** Which avatar is on the stage, and how the interface names it. "rocketbox" is the realistic default, "vrm" the anime model kept for comparison (?avatar=legacy). */
export type AvatarKind = "rocketbox" | "vrm" | "glb" | "procedural";

/** Both VRM based avatars share the rig, the retargeter and the framing logic. */
export const isVrmKind = (k: AvatarKind | null): boolean => k === "rocketbox" || k === "vrm";

export function avatarLabel(kind: AvatarKind | null): string {
  return kind === "rocketbox" ? "Avatar: realistic (Rocketbox)" : kind === "vrm" ? "Avatar: anime (VRM)" : kind === "glb" ? "Avatar: Mixamo model" : kind === "procedural" ? "Avatar: built-in figure" : "Avatar: loading";
}

/** The sentence under the stage that says what the model is and what its face does (nothing about the face is signer validated). */
export function avatarNote(kind: AvatarKind | null): string {
  switch (kind) {
    case "rocketbox":
      return "realistic model (Microsoft Rocketbox Female_Adult_03, MIT licence) from /avatar/rocketbox_f03.vrm; the face is neutral with blinking, no emotional or grammatical expression is shown";
    case "vrm":
      return "anime model (VRM) from /avatar/signer.vrm; the face is neutral with blinking, no emotional or grammatical expression is shown";
    case "glb":
      return "Mixamo model from /avatar/signer.glb (terms not yet confirmed)";
    case "procedural":
      return "built in procedural humanoid (no avatar file found or usable)";
    default:
      return "loading the 3D model…";
  }
}

/** What the sentence's non manual markers (negation, questions) look like on every avatar: a small head movement, never a facial expression. */
export function nmmNote(kind: AvatarKind | null): string {
  void kind;
  return "Shown only as a small rule-based head movement (an approximation, not signer-validated); the face stays neutral and blinks.";
}
