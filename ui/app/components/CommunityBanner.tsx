import React from "react";
import { useCurrentTheme } from "@dynatrace/strato-components/core";
import Colors from "@dynatrace/strato-design-tokens/colors";

// Tiles follow the theme, so the illustration works in the light and the dark theme.
const TILE_STYLE = {
  fill: Colors.Background.Surface.Default,
  stroke: Colors.Border.Neutral.Default,
};

/**
 * Decorative illustration for the start page: tiles for the apps a community builds, joined
 * around a central hub, with the 360Performance logo on one tile. It is drawn at the right edge
 * and fades out towards the left so that text can sit on top of it. The logo takes the purple of
 * the other glyphs, a little lighter on the dark theme.
 */
export const CommunityBanner = () => {
  const logoFill = useCurrentTheme() === "dark" ? "#A89BF0" : "#7B61D1";
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1600 400"
      width="100%"
      height="100%"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id="cm-fade"
          x1="640"
          y1="0"
          x2="1010"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="cm-reveal">
          <rect width="1600" height="400" fill="url(#cm-fade)" />
        </mask>
        <radialGradient id="cm-glow">
          <stop offset="0" stopColor="#8FA8FF" stopOpacity=".35" />
          <stop offset="1" stopColor="#8FA8FF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cm-hub" cx=".35" cy=".3" r=".9">
          <stop offset="0" stopColor="#7FA3FF" />
          <stop offset=".55" stopColor="#6C5CE0" />
          <stop offset="1" stopColor="#3A8F95" />
        </radialGradient>
        <filter id="cm-lift" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow
            dx="0"
            dy="6"
            stdDeviation="7"
            floodColor="#3B4A7A"
            floodOpacity=".16"
          />
        </filter>
        <filter id="cm-b0" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <filter id="cm-b1" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <filter id="cm-b2" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <g>
        <g mask="url(#cm-reveal)">
          <g filter="url(#cm-b2)">
            <g transform="translate(741.4 65.5) rotate(-16.1)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <rect
                  x="-24"
                  y="2"
                  width="12"
                  height="22"
                  rx="4"
                  fill="#5B8DEF"
                />
                <rect
                  x="-6"
                  y="-12"
                  width="12"
                  height="36"
                  rx="4"
                  fill="#7B61D1"
                />
                <rect
                  x="12"
                  y="-24"
                  width="12"
                  height="48"
                  rx="4"
                  fill="#3CB5A0"
                />
              </g>
            </g>
            <g transform="translate(699.6 207.8) rotate(-13.6)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-24 12 a24 24 0 0 1 48 0"
                  fill="none"
                  stroke="#F2A33C"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d="M0 12 L12 -8"
                  stroke="#7B61D1"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <circle cx="0" cy="12" r="5" fill="#7B61D1" />
              </g>
            </g>
            <g transform="translate(803.4 313.9) rotate(-14.8)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <g transform="translate(-31 -31) scale(.775)">
                  <g transform="matrix(1.3333333,0,0,-1.3333333,0,75.590533)">
                    <g transform="translate(-0.70263573,-2.8750446)">
                      <g transform="translate(21.826937,8.7014)">
                        <path
                          d="m 0,0 c 0,1.879 -1.171,2.969 -4.281,2.969 -0.444,0 -0.646,0.061 -0.646,0.242 0,0.101 0.061,0.243 0.202,0.424 l 3.715,5.008 h -6.562 c -0.303,0 -0.404,0.081 -0.404,0.403 v 0.485 c 0,0.324 0.101,0.404 0.404,0.404 h 8.4 c 0.303,0 0.444,-0.08 0.444,-0.263 C 1.272,9.552 1.191,9.39 1.03,9.168 L -2.807,4.1 c 2.585,-0.223 4.18,-1.575 4.18,-4.039 0,-2.766 -2.262,-4.463 -5.23,-4.463 -1.857,0 -3.331,0.666 -4.704,1.797 -0.122,0.102 -0.203,0.203 -0.203,0.303 0,0.082 0.041,0.162 0.121,0.263 l 0.364,0.485 c 0.081,0.1 0.162,0.161 0.242,0.161 0.081,0 0.162,-0.04 0.263,-0.121 1.09,-0.908 2.403,-1.595 3.978,-1.595 C -1.474,-3.109 0,-1.837 0,0"
                          fill={logoFill}
                        />
                      </g>
                      <g transform="translate(30.196937,5.592)">
                        <path
                          d="m 0,0 c 1.999,0 3.554,1.292 3.554,3.474 0,1.978 -1.474,3.27 -3.473,3.27 -1.999,0 -3.554,-1.292 -3.554,-3.392 C -3.473,1.312 -1.999,0 0,0 m 0.747,13.045 h 0.485 c 0.282,0 0.424,-0.061 0.424,-0.202 0,-0.081 -0.041,-0.182 -0.142,-0.323 L -2.019,7.451 c 0.545,0.323 1.353,0.586 2.261,0.586 2.484,0 4.685,-1.737 4.685,-4.523 0,-3.09 -2.282,-4.806 -4.988,-4.806 -2.584,0 -4.785,1.616 -4.785,4.603 0,1.636 0.545,2.949 1.797,4.786 L 0,12.58 c 0.262,0.384 0.363,0.465 0.747,0.465"
                          fill={logoFill}
                        />
                      </g>
                      <g transform="translate(42.830437,5.592)">
                        <path
                          d="m 0,0 c 2.585,0 4.382,2.545 4.382,5.957 0,3.675 -1.757,5.997 -4.382,5.997 -2.645,0 -4.341,-2.322 -4.341,-5.997 C -4.341,2.363 -2.625,0 0,0 m 0.02,13.247 c 3.251,0 5.735,-2.726 5.735,-7.249 0,-4.524 -2.504,-7.29 -5.775,-7.29 -3.231,0 -5.694,2.625 -5.694,7.209 0,4.502 2.443,7.33 5.734,7.33"
                          fill={logoFill}
                        />
                      </g>
                    </g>
                    <g transform="matrix(2.0753474,0,0,2.0753474,-235.79781,-24.414851)">
                      <g transform="translate(123.734,31.2871)">
                        <path
                          d="m 0,0 0.006,-0.005 c 0.205,0.331 0.441,0.647 0.728,0.934 2.024,2.024 5.305,2.024 7.329,0 0.954,-0.953 1.441,-2.186 1.496,-3.434 l 2.909,7.566 c 0.093,0.243 -0.029,0.366 -0.272,0.272 L 9.434,4.272 C 6.058,6.703 1.327,6.409 -1.71,3.372 -4.209,0.873 -4.852,-2.774 -3.648,-5.869 Z"
                          fill={logoFill}
                        />
                      </g>
                      <g transform="translate(136.1796,31.684)">
                        <path
                          d="m 0,0 -3.647,-5.869 -0.007,0.006 c -0.206,-0.331 -0.441,-0.648 -0.728,-0.935 -2.024,-2.024 -5.306,-2.024 -7.33,0 -0.953,0.953 -1.44,2.186 -1.496,3.434 l -2.908,-7.566 c -0.094,-0.243 0.029,-0.366 0.272,-0.272 l 2.761,1.061 c 3.376,-2.431 8.107,-2.137 11.144,0.9 C 0.56,-6.742 1.203,-3.095 0,0"
                          fill={logoFill}
                        />
                      </g>
                      <g transform="translate(126.2237,30.46)">
                        <path
                          d="m 0,0 c -1.054,-1.054 -1.054,-2.763 0,-3.818 1.054,-1.054 2.763,-1.054 3.818,0 1.054,1.055 1.054,2.764 0,3.818 C 2.763,1.054 1.054,1.054 0,0"
                          fill={logoFill}
                        />
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </g>
            <g transform="translate(761.6 456.2) rotate(-14.9)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-14 -10 H8 V14"
                  fill="none"
                  stroke="#7B61D1"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="-16" cy="-10" r="9" fill="#5B8DEF" />
                <rect
                  x="-1"
                  y="10"
                  width="18"
                  height="18"
                  rx="5"
                  fill="#F2A33C"
                />
              </g>
            </g>
          </g>
          <g filter="url(#cm-b1)">
            <g transform="translate(887.0 29.2) rotate(-18.2)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-14 -10 H8 V14"
                  fill="none"
                  stroke="#7B61D1"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="-16" cy="-10" r="9" fill="#5B8DEF" />
                <rect
                  x="-1"
                  y="10"
                  width="18"
                  height="18"
                  rx="5"
                  fill="#F2A33C"
                />
              </g>
            </g>
            <g transform="translate(1032.5 -7.1) rotate(-12.2)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-22 -14 h14 a8 8 0 1 1 16 0 h14 v14 a8 8 0 1 0 0 16 v14 h-44 z"
                  fill="#3CB5A0"
                />
              </g>
            </g>
            <g transform="translate(845.2 171.5) rotate(-15.6)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <circle
                  cx="-4"
                  cy="-4"
                  r="16"
                  fill="none"
                  stroke="#7B61D1"
                  strokeWidth="7"
                />
                <path
                  d="M8 8 L24 24"
                  stroke="#5B8DEF"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              </g>
            </g>
            <g transform="translate(1572.9 -9.9) rotate(-19.6)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-24 14 L-8 -4 L6 6 L24 -18"
                  fill="none"
                  stroke="#5B8DEF"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="-8" cy="-4" r="5" fill="#F2A33C" />
                <circle cx="24" cy="-18" r="5" fill="#F2A33C" />
              </g>
            </g>
            <g transform="translate(948.9 277.6) rotate(-19.2)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <rect
                  x="-24"
                  y="-24"
                  width="21"
                  height="21"
                  rx="6"
                  fill="#F2A33C"
                />
                <rect
                  x="3"
                  y="-24"
                  width="21"
                  height="21"
                  rx="6"
                  fill="#5B8DEF"
                />
                <rect
                  x="-24"
                  y="3"
                  width="21"
                  height="21"
                  rx="6"
                  fill="#3CB5A0"
                />
                <rect
                  x="3"
                  y="3"
                  width="21"
                  height="21"
                  rx="6"
                  fill="#7B61D1"
                />
              </g>
            </g>
            <g transform="translate(1531.1 132.4) rotate(-18.9)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <rect
                  x="-24"
                  y="2"
                  width="12"
                  height="22"
                  rx="4"
                  fill="#5B8DEF"
                />
                <rect
                  x="-6"
                  y="-12"
                  width="12"
                  height="36"
                  rx="4"
                  fill="#7B61D1"
                />
                <rect
                  x="12"
                  y="-24"
                  width="12"
                  height="48"
                  rx="4"
                  fill="#3CB5A0"
                />
              </g>
            </g>
            <g transform="translate(907.1 419.9) rotate(-10.1)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-22 -14 h14 a8 8 0 1 1 16 0 h14 v14 a8 8 0 1 0 0 16 v14 h-44 z"
                  fill="#3CB5A0"
                />
              </g>
            </g>
            <g transform="translate(1634.8 238.5) rotate(-12.5)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <circle
                  cx="-4"
                  cy="-4"
                  r="16"
                  fill="none"
                  stroke="#7B61D1"
                  strokeWidth="7"
                />
                <path
                  d="M8 8 L24 24"
                  stroke="#5B8DEF"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              </g>
            </g>
            <g transform="translate(1447.5 417.1) rotate(-13.1)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-10 -16 L-24 0 L-10 16 M10 -16 L24 0 L10 16"
                  fill="none"
                  stroke="#3CB5A0"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
            <g transform="translate(1593.0 380.8) rotate(-15.2)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-24 14 L-8 -4 L6 6 L24 -18"
                  fill="none"
                  stroke="#5B8DEF"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="-8" cy="-4" r="5" fill="#F2A33C" />
                <circle cx="24" cy="-18" r="5" fill="#F2A33C" />
              </g>
            </g>
          </g>
          <g filter="url(#cm-b0)">
            <g transform="translate(1178.1 -43.4) rotate(-19.1)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-22 14 a14 14 0 0 1 4 -27 a18 18 0 0 1 34 4 a12 12 0 0 1 2 23 z"
                  fill="#5B8DEF"
                />
              </g>
            </g>
            <g transform="translate(990.7 135.2) rotate(-19.3)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <g transform="translate(-31 -31) scale(.775)">
                  <g transform="matrix(1.3333333,0,0,-1.3333333,0,75.590533)">
                    <g transform="translate(-0.70263573,-2.8750446)">
                      <g transform="translate(21.826937,8.7014)">
                        <path
                          d="m 0,0 c 0,1.879 -1.171,2.969 -4.281,2.969 -0.444,0 -0.646,0.061 -0.646,0.242 0,0.101 0.061,0.243 0.202,0.424 l 3.715,5.008 h -6.562 c -0.303,0 -0.404,0.081 -0.404,0.403 v 0.485 c 0,0.324 0.101,0.404 0.404,0.404 h 8.4 c 0.303,0 0.444,-0.08 0.444,-0.263 C 1.272,9.552 1.191,9.39 1.03,9.168 L -2.807,4.1 c 2.585,-0.223 4.18,-1.575 4.18,-4.039 0,-2.766 -2.262,-4.463 -5.23,-4.463 -1.857,0 -3.331,0.666 -4.704,1.797 -0.122,0.102 -0.203,0.203 -0.203,0.303 0,0.082 0.041,0.162 0.121,0.263 l 0.364,0.485 c 0.081,0.1 0.162,0.161 0.242,0.161 0.081,0 0.162,-0.04 0.263,-0.121 1.09,-0.908 2.403,-1.595 3.978,-1.595 C -1.474,-3.109 0,-1.837 0,0"
                          fill={logoFill}
                        />
                      </g>
                      <g transform="translate(30.196937,5.592)">
                        <path
                          d="m 0,0 c 1.999,0 3.554,1.292 3.554,3.474 0,1.978 -1.474,3.27 -3.473,3.27 -1.999,0 -3.554,-1.292 -3.554,-3.392 C -3.473,1.312 -1.999,0 0,0 m 0.747,13.045 h 0.485 c 0.282,0 0.424,-0.061 0.424,-0.202 0,-0.081 -0.041,-0.182 -0.142,-0.323 L -2.019,7.451 c 0.545,0.323 1.353,0.586 2.261,0.586 2.484,0 4.685,-1.737 4.685,-4.523 0,-3.09 -2.282,-4.806 -4.988,-4.806 -2.584,0 -4.785,1.616 -4.785,4.603 0,1.636 0.545,2.949 1.797,4.786 L 0,12.58 c 0.262,0.384 0.363,0.465 0.747,0.465"
                          fill={logoFill}
                        />
                      </g>
                      <g transform="translate(42.830437,5.592)">
                        <path
                          d="m 0,0 c 2.585,0 4.382,2.545 4.382,5.957 0,3.675 -1.757,5.997 -4.382,5.997 -2.645,0 -4.341,-2.322 -4.341,-5.997 C -4.341,2.363 -2.625,0 0,0 m 0.02,13.247 c 3.251,0 5.735,-2.726 5.735,-7.249 0,-4.524 -2.504,-7.29 -5.775,-7.29 -3.231,0 -5.694,2.625 -5.694,7.209 0,4.502 2.443,7.33 5.734,7.33"
                          fill={logoFill}
                        />
                      </g>
                    </g>
                    <g transform="matrix(2.0753474,0,0,2.0753474,-235.79781,-24.414851)">
                      <g transform="translate(123.734,31.2871)">
                        <path
                          d="m 0,0 0.006,-0.005 c 0.205,0.331 0.441,0.647 0.728,0.934 2.024,2.024 5.305,2.024 7.329,0 0.954,-0.953 1.441,-2.186 1.496,-3.434 l 2.909,7.566 c 0.093,0.243 -0.029,0.366 -0.272,0.272 L 9.434,4.272 C 6.058,6.703 1.327,6.409 -1.71,3.372 -4.209,0.873 -4.852,-2.774 -3.648,-5.869 Z"
                          fill={logoFill}
                        />
                      </g>
                      <g transform="translate(136.1796,31.684)">
                        <path
                          d="m 0,0 -3.647,-5.869 -0.007,0.006 c -0.206,-0.331 -0.441,-0.648 -0.728,-0.935 -2.024,-2.024 -5.306,-2.024 -7.33,0 -0.953,0.953 -1.44,2.186 -1.496,3.434 l -2.908,-7.566 c -0.094,-0.243 0.029,-0.366 0.272,-0.272 l 2.761,1.061 c 3.376,-2.431 8.107,-2.137 11.144,0.9 C 0.56,-6.742 1.203,-3.095 0,0"
                          fill={logoFill}
                        />
                      </g>
                      <g transform="translate(126.2237,30.46)">
                        <path
                          d="m 0,0 c -1.054,-1.054 -1.054,-2.763 0,-3.818 1.054,-1.054 2.763,-1.054 3.818,0 1.054,1.055 1.054,2.764 0,3.818 C 2.763,1.054 1.054,1.054 0,0"
                          fill={logoFill}
                        />
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            </g>
            <g transform="translate(1427.4 26.4) rotate(-13.9)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-10 -16 L-24 0 L-10 16 M10 -16 L24 0 L10 16"
                  fill="none"
                  stroke="#3CB5A0"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
            <g transform="translate(1052.6 383.6) rotate(-18.5)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M-22 14 a14 14 0 0 1 4 -27 a18 18 0 0 1 34 4 a12 12 0 0 1 2 23 z"
                  fill="#5B8DEF"
                />
              </g>
            </g>
            <g transform="translate(1489.3 274.8) rotate(-17.3)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M0 -26 L23 -13 V13 L0 26 L-23 13 V-13 Z"
                  fill="#7B61D1"
                />
                <circle r="8" fill="#ffffff" />
              </g>
            </g>
            <g transform="translate(1301.9 453.4) rotate(-8.6)">
              <rect
                x="-58"
                y="-58"
                width="116"
                height="116"
                rx="28"
                style={TILE_STYLE}
                fillOpacity=".92"
                strokeWidth="1.5"
                filter="url(#cm-lift)"
              />
              <g transform="scale(1.05)">
                <path
                  d="M0 -26 L23 -13 V13 L0 26 L-23 13 V-13 Z"
                  fill="#7B61D1"
                />
                <circle r="8" fill="#ffffff" />
              </g>
            </g>
          </g>
          <circle cx="1240" cy="205" r="210" fill="url(#cm-glow)" />
          <line
            x1="1240"
            y1="205"
            x2="1128"
            y2="153"
            stroke="#9AA6D6"
            strokeOpacity=".65"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="1240"
            y1="205"
            x2="1248"
            y2="93"
            stroke="#9AA6D6"
            strokeOpacity=".65"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="1240"
            y1="205"
            x2="1358"
            y2="159"
            stroke="#9AA6D6"
            strokeOpacity=".65"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="1240"
            y1="205"
            x2="1342"
            y2="275"
            stroke="#9AA6D6"
            strokeOpacity=".65"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="1240"
            y1="205"
            x2="1210"
            y2="315"
            stroke="#9AA6D6"
            strokeOpacity=".65"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="1240"
            y1="205"
            x2="1116"
            y2="257"
            stroke="#9AA6D6"
            strokeOpacity=".65"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="1128"
            y1="153"
            x2="1248"
            y2="93"
            stroke="#9AA6D6"
            strokeOpacity=".35"
            strokeWidth="2"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          <line
            x1="1248"
            y1="93"
            x2="1358"
            y2="159"
            stroke="#9AA6D6"
            strokeOpacity=".35"
            strokeWidth="2"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          <line
            x1="1358"
            y1="159"
            x2="1342"
            y2="275"
            stroke="#9AA6D6"
            strokeOpacity=".35"
            strokeWidth="2"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          <line
            x1="1342"
            y1="275"
            x2="1210"
            y2="315"
            stroke="#9AA6D6"
            strokeOpacity=".35"
            strokeWidth="2"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          <line
            x1="1210"
            y1="315"
            x2="1116"
            y2="257"
            stroke="#9AA6D6"
            strokeOpacity=".35"
            strokeWidth="2"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          <line
            x1="1116"
            y1="257"
            x2="1128"
            y2="153"
            stroke="#9AA6D6"
            strokeOpacity=".35"
            strokeWidth="2"
            strokeDasharray="2 7"
            strokeLinecap="round"
          />
          <circle
            cx="1128"
            cy="153"
            r="22"
            fill="#5B8DEF"
            filter="url(#cm-lift)"
          />
          <circle
            cx="1121.4"
            cy="146.4"
            r="6.2"
            fill="#fff"
            fillOpacity=".75"
          />
          <circle
            cx="1248"
            cy="93"
            r="26"
            fill="#7B61D1"
            filter="url(#cm-lift)"
          />
          <circle cx="1240.2" cy="85.2" r="7.3" fill="#fff" fillOpacity=".75" />
          <circle
            cx="1358"
            cy="159"
            r="20"
            fill="#F2A33C"
            filter="url(#cm-lift)"
          />
          <circle
            cx="1352.0"
            cy="153.0"
            r="5.6"
            fill="#fff"
            fillOpacity=".75"
          />
          <circle
            cx="1342"
            cy="275"
            r="24"
            fill="#3CB5A0"
            filter="url(#cm-lift)"
          />
          <circle
            cx="1334.8"
            cy="267.8"
            r="6.7"
            fill="#fff"
            fillOpacity=".75"
          />
          <circle
            cx="1210"
            cy="315"
            r="19"
            fill="#7B61D1"
            filter="url(#cm-lift)"
          />
          <circle
            cx="1204.3"
            cy="309.3"
            r="5.3"
            fill="#fff"
            fillOpacity=".75"
          />
          <circle
            cx="1116"
            cy="257"
            r="25"
            fill="#3CB5A0"
            filter="url(#cm-lift)"
          />
          <circle
            cx="1108.5"
            cy="249.5"
            r="7.0"
            fill="#fff"
            fillOpacity=".75"
          />
          <circle
            cx="1240"
            cy="205"
            r="50"
            fill="url(#cm-hub)"
            filter="url(#cm-lift)"
          />
          <circle cx="1226" cy="189" r="13" fill="#fff" fillOpacity=".9" />
        </g>
      </g>
    </svg>
  );
};
