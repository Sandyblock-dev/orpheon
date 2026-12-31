import { BODIES, type PhoneSymbol, type Score } from "../contract.ts";
import { renderWav } from "../app/audio/export.ts";

const $ = (id: string) => document.getElementById(id)!;
const ids = ["pitch","lungs","glottis","register","vibrato","room"];
const suffix: Record<string,string> = { pitch:" Hz", vibrato:" cents" };
for (const id of ids) {
  const input = $(id) as HTMLInputElement;
  const output = $(id+"Out");
  const update = () => output.textContent = input.value + (suffix[id] ?? "");
  input.addEventListener("input", update);
  update();
}

let rendered: Blob | null = null;
let audioUrl: string | null = null;
const renderButton = $("render") as HTMLButtonElement;
const playButton = $("play") as HTMLButtonElement;
const downloadButton = $("download") as HTMLButtonElement;
const status = $("status");
const audio = $("audio") as HTMLAudioElement;

renderButton.addEventListener("click", async () => {
  renderButton.disabled = true;
  playButton.disabled = true;
  downloadButton.disabled = true;
  status.textContent = "Synthesizing with Orpheon…";
  try {
    const value = (id: string) => Number(($(id) as HTMLInputElement).value);
    const phone = ($("phone") as HTMLSelectElement).value as PhoneSymbol;
    const bodyName = ($("body") as HTMLSelectElement).value as keyof typeof BODIES;
    const score: Score = {
      phones: [{ ph: phone, t: 0, d: 1.35, stress: 1 }],
      pitch: [{ t: 0, v: value("pitch") }],
      lungs: [{ t: 0, v: value("lungs") }],
      glottis: [{ t: 0, v: value("glottis") }],
      register: [{ t: 0, v: value("register") }],
      vibrato: [{ t: 0, v: value("vibrato") }],
      length: 1.45,
    };
    const result = await renderWav({
      sampleRate: 44100,
      tail: 1.35,
      parts: [{ body: BODIES[bodyName], score, level: 1, place: 0 }],
    }, value("room"), (done) => {
      status.textContent = `Rendering… ${Math.round(done * 100)}%`;
    });
    rendered = result.wav;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = URL.createObjectURL(rendered);
    audio.src = audioUrl;
    audio.style.display = "block";
    playButton.disabled = false;
    downloadButton.disabled = false;
    status.textContent = `Done · ${result.seconds.toFixed(2)}s · peak ${result.peak.toFixed(3)} · rendered in ${result.took.toFixed(2)}s`;
  } catch (error) {
    status.textContent = "Render failed: " + (error instanceof Error ? error.message : String(error));
  } finally {
    renderButton.disabled = false;
  }
});
playButton.addEventListener("click", () => { void audio.play(); });
downloadButton.addEventListener("click", () => {
  if (!rendered) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(rendered);
  link.download = "AKARI_KUREHA_test-vowel.wav";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
});
