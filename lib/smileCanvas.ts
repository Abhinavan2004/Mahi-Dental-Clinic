export const SMILE_STYLES = [
  "Whiter teeth",
  "Straighter teeth",
  "Gap correction",
  "Veneers",
  "Crown improvements",
  "Smile makeover",
];

export type SmileRect = { x: number; y: number; w: number; h: number };

export const SAMPLE_BOX: SmileRect = { x: 0.126, y: 0.343, w: 0.748, h: 0.31 };

export function drawSample(c: CanvasRenderingContext2D, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#cfcef4");
  grad.addColorStop(0.46, "#f1ecff");
  grad.addColorStop(1, "#b0e5e5");
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  c.save();
  c.scale(w / 800, h / 440);
  c.translate(0, -8);
  const lip = c.createLinearGradient(0, 125, 0, 337);
  lip.addColorStop(0, "#a7526f");
  lip.addColorStop(0.25, "#c77586");
  lip.addColorStop(0.56, "#873958");
  lip.addColorStop(0.82, "#e58d98");
  lip.addColorStop(1, "#b15f76");
  c.fillStyle = lip;
  c.beginPath();
  c.moveTo(89, 145);
  c.bezierCurveTo(205, 180, 293, 98, 399, 144);
  c.bezierCurveTo(501, 101, 603, 181, 711, 145);
  c.bezierCurveTo(582, 390, 209, 396, 89, 145);
  c.shadowColor = "#59316333";
  c.shadowOffsetY = 12;
  c.shadowBlur = 18;
  c.fill();
  c.shadowColor = "transparent";
  c.fillStyle = "#552c43";
  c.beginPath();
  c.moveTo(105, 155);
  c.bezierCurveTo(288, 190, 505, 187, 695, 155);
  c.bezierCurveTo(557, 321, 247, 321, 105, 155);
  c.fill();
  c.clip();
  for (const side of [-1, 1]) {
    let offset = 4;
    [76, 58, 49, 41, 35, 31].forEach((width, i) => {
      c.save();
      c.translate(
        400 + side * (offset + width / 2),
        [262, 249, 245, 234, 220, 209][i],
      );
      c.rotate(side * [-0.014, -0.1, -0.2, -0.26, -0.39, -0.44][i]);
      const g = c.createLinearGradient(-width * 0.52, -3, width * 0.49, -50);
      g.addColorStop(0, "#b59f8b");
      g.addColorStop(0.16, "#efe3cb");
      g.addColorStop(0.53, "#f5e9d3");
      g.addColorStop(1, "#c8bba6");
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(-width / 2, -102, width, 102, [8, 8, 14, 14]);
      c.fill();
      c.fillStyle = "rgba(85,49,67," + i * 0.061 + ")";
      c.fill();
      c.restore();
      offset += width + 0.9;
    });
  }
  const shade = c.createLinearGradient(0, 156, 0, 220);
  shade.addColorStop(0, "#61263e77");
  shade.addColorStop(1, "#61263e00");
  c.fillStyle = shade;
  c.fillRect(90, 150, 620, 120);
  c.restore();
}
