/* eslint-disable @next/next/no-img-element -- ImageResponse requires a native image element. */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Alexis Nazareno and his personal portfolio";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const portrait = await readFile(
    path.join(process.cwd(), "public", "images", "ask-me.png"),
  );
  const portraitSource = `data:image/png;base64,${portrait.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background:
            "linear-gradient(125deg, #07151b 0%, #0c3034 54%, #28265f 100%)",
          color: "#f5fffc",
          display: "flex",
          height: "100%",
          justifyContent: "space-between",
          overflow: "hidden",
          padding: "56px 66px",
          position: "relative",
          width: "100%",
        }}
      >
        <div
          style={{
            border: "1px solid rgba(115, 240, 218, 0.2)",
            borderRadius: "50%",
            height: 560,
            position: "absolute",
            right: -120,
            top: -190,
            width: 560,
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxWidth: 610,
            position: "relative",
          }}
        >
          <div
            style={{
              background: "rgba(91, 224, 191, 0.12)",
              border: "1px solid rgba(91, 224, 191, 0.35)",
              borderRadius: 999,
              color: "#8ef2d4",
              display: "flex",
              fontSize: 20,
              fontWeight: 600,
              letterSpacing: 2,
              marginBottom: 28,
              padding: "12px 20px",
              alignSelf: "flex-start",
            }}
          >
            PERSONAL PORTFOLIO
          </div>
          <div
            style={{
              fontSize: 70,
              fontWeight: 700,
              letterSpacing: -2,
              lineHeight: 1.05,
            }}
          >
            Alexis Nazareno
          </div>
          <div
            style={{
              color: "#b8d5d3",
              fontSize: 28,
              marginTop: 18,
            }}
          >
            Web development, projects, and experience
          </div>
          <div
            style={{
              background: "linear-gradient(90deg, #34d6ae, #6863ed)",
              borderRadius: 99,
              height: 5,
              marginTop: 34,
              width: 250,
            }}
          />
        </div>
        <img
          alt=""
          height={400}
          src={portraitSource}
          style={{
            objectFit: "contain",
            position: "relative",
            width: 400,
          }}
        />
      </div>
    ),
    size,
  );
}
