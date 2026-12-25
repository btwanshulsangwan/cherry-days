import { Heart } from "lucide-react";
export function Binding() {
  return (
    <>
      <div className="ribbon">
        <Heart size={14} fill="currentColor" />
      </div>
      <div className="binding" aria-hidden>
        {[1, 2].map((n) => (
          <div key={n}>
            {[1, 2, 3].map((i) => (
              <div className="ring" key={i}>
                <i />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
export function Love() {
  return (
    <svg className="heart" viewBox="0 0 42 40" aria-hidden>
      <path
        d="M23 36C15 23 -2 11 6 5 11 1 18 8 21 15 25 3 34 0 37 8 42 18 22 31 19 37"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function Cherry() {
  return <img className="cherry" src="/cherries.svg" alt="" />;
}
export function Mood({ i }: { i: number }) {
  const c = ["#a5bbe5", "#c7afe6", "#ffd67e", "#ffb588", "#ff93a6"][i];
  return (
    <svg className="face" viewBox="0 0 60 60" aria-hidden>
      <circle cx="30" cy="30" r="28" fill={c} />
      <g stroke="#65303a" strokeWidth="3" fill="none" strokeLinecap="round">
        <path
          d={
            [
              "M20 43Q30 30 40 43",
              "M22 41Q30 34 38 41",
              "M24 39H36",
              "M21 35Q30 47 39 35",
              "M19 34Q30 57 41 34Z",
            ][i]
          }
          fill={i === 4 ? "#65303a" : "none"}
        />
        {[20, 40].map((x) => (
          <g key={x} transform={"translate(" + x + " 23)"}>
            {i === 4 ? (
              <path
                d="M0 5C-15 -5 -3 -9 0 -4 4 -10 13 -4 0 5"
                fill="#ba183d"
                stroke="none"
              />
            ) : i === 3 ? (
              <path d="M-4 2Q0 -6 4 2" />
            ) : (
              <path d="M0 -2V2" />
            )}
          </g>
        ))}
      </g>
      <g fill="#dd6075" opacity=".45">
        <ellipse cx="13" cy="31" rx="5" ry="3" />
        <ellipse cx="47" cy="31" rx="5" ry="3" />
      </g>
    </svg>
  );
}
// An original vector postcard. All texture is generated from coordinates.
export function Postcard() {
  const noise = (i: number) => Math.abs(Math.sin(i * 97.73) * 413.81) % 1;
  return (
    <svg
      viewBox="0 0 360 290"
      role="img"
      aria-label="A red train beside a lake under cherry blossoms and a snowy mountain"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#8cc3ef" />
          <stop offset=".53" stopColor="#f6eedc" />
          <stop offset=".54" stopColor="#98ccc3" />
          <stop offset="1" stopColor="#53868f" />
        </linearGradient>
        <filter id="paper">
          <feTurbulence
            baseFrequency=".56"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H360V290H0Z" />
      <path
        d="M77 155L159 109 209 60 237 58 287 107 360 147V158Z"
        fill="#6482ae"
      />
      <path
        d="M150 115L209 60 237 58 292 112 252 88 264 106 232 81 217 99 219 80 190 109 200 86Z"
        fill="#fff9eb"
      />
      <path
        d="M210 61L188 106 142 151H93L155 111Z"
        fill="#ffd2ba"
        opacity=".6"
      />
      <path
        d="M0 85Q82 103 112 143L150 133 221 154 310 132 360 121V162H0Z"
        fill="#5b8170"
      />
      {Array.from({ length: 52 }, (_, i) => (
        <rect
          key={i}
          x={noise(i) * 360}
          y={149 + noise(i + 1) * 10}
          width={noise(i + 3) * 10 + 3}
          height="5"
          fill={i % 2 ? "#fde6c7" : "#ead5be"}
        />
      ))}
      {Array.from({ length: 76 }, (_, i) => (
        <path
          key={i}
          d={
            "M" +
            noise(i + 1) * 360 +
            " " +
            (164 + noise(i) * 52) +
            "h" +
            (2 + noise(i + 2) * 38)
          }
          stroke="#fff4d4"
          strokeWidth={noise(i + 6) * 2}
          opacity=".69"
        />
      ))}
      <path d="M0 212L360 199V290H0Z" fill="#6c8950" />
      <path d="M0 236L360 221" stroke="#63413c" strokeWidth="8" />
      <g transform="translate(30 202) rotate(-2)">
        {[0, 1, 2].map((i) => (
          <g key={i} transform={"translate(" + i * 96 + " 0)"}>
            <rect width="93" height="29" rx="4" fill="#ba252d" />
            <path d="M1 20H92M4 1H89" stroke="#ffe3a0" strokeWidth="3" />
            {Array.from({ length: 7 }, (_, j) => (
              <rect
                key={j}
                x={4 + j * 12.5}
                y="5"
                width="10"
                height="11"
                fill={j === 2 ? "#fdd9b1" : "#2c4b55"}
              />
            ))}
          </g>
        ))}
      </g>
      <g fill="none" stroke="#553430" strokeLinecap="round">
        <path
          d="M-6 234Q7 94 116 24L197 -7M30 130Q73 84 143 94"
          strokeWidth="9"
        />
        <path
          d="M50 91L40 22 87 -7M89 42Q177 55 236 2M90 90L125 70 180 69M311 58L362 13"
          strokeWidth="4"
        />
      </g>
      {Array.from({ length: 540 }, (_, i) => {
        const j = i % 5;
        const x =
          [60, 160, 25, 122, 347][j] +
          (noise(i + 17) - 0.5) * [145, 180, 102, 133, 89][j];
        const y =
          [17, 25, 93, 79, 21][j] +
          (noise(i + 289) - 0.5) * [66, 56, 115, 46, 96][j] -
          x * 0.09;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={1 + noise(i + 92) * 7}
            fill={
              [
                "#fcadb4",
                "#ec8389",
                "#ffcfcf",
                "#fff0e0",
                "#e9889c",
                "#ffbec1",
              ][i % 6]
            }
            opacity=".86"
          />
        );
      })}
      {Array.from({ length: 380 }, (_, i) => (
        <ellipse
          key={i}
          cx={noise(i) * 365}
          cy={236 + noise(i + 23) * 61}
          rx={noise(i + 4) * 5}
          ry="3"
          fill={["#ffb5c1", "#d85a65", "#ebaf43", "#fffbd6", "#7a9c47"][i % 5]}
        />
      ))}
      <rect width="360" height="290" filter="url(#paper)" opacity=".22" />
    </svg>
  );
}
