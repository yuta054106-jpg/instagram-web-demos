"use strict";

const form = document.querySelector("form");
const roof = document.querySelector("#roof");
const rain = document.querySelector("#rain");
const pots = document.querySelector("#pots");
const result = document.querySelector(".result");
const error = document.querySelector("#error");
const litres = document.querySelector("#litres");
const usage = document.querySelector("#usage");
const capacity = document.querySelector("#capacity");
const format = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 1 });

function updateTrial() {
  const roofInvalid = !roof.validity.valid;
  const rainInvalid = !rain.validity.valid;
  roof.setAttribute("aria-invalid", roofInvalid);
  rain.setAttribute("aria-invalid", rainInvalid);
  error.hidden = !roofInvalid && !rainInvalid;
  result.hidden = !error.hidden;

  if (!error.hidden) {
    const messages = [];
    if (roofInvalid) messages.push("屋根の面積を1〜100 m²の整数で入力してください。");
    if (rainInvalid) messages.push("雨量を0〜100 mmの整数で入力してください。");
    error.textContent = messages.join(" ");
    return;
  }

  const possibleLitres = roof.valueAsNumber * rain.valueAsNumber * 0.8;
  const storedLitres = Math.min(possibleLitres, 80);
  const potCount = Number(pots.value);
  const rounds = Math.floor(storedLitres / (potCount * 0.5));
  litres.textContent = format.format(storedLitres);
  usage.textContent = storedLitres === 0
    ? "この条件では雨水が貯まりません。"
    : rounds === 0
      ? `${potCount}鉢すべてに水やりするには足りません。`
      : `${potCount}鉢にまとめて水やり 約${rounds}回分`;
  capacity.hidden = possibleLitres < 80;
}

form.addEventListener("input", updateTrial);
form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("reset", () => requestAnimationFrame(updateTrial));
updateTrial();
form.hidden = false;
