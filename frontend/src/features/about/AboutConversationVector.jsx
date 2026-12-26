import React from 'react';

/**
 * Lightweight inline SVG vector illustration (editorial line-art style)
 * Depicts a warm telecounseling conversation between a Humind practitioner
 * (wearing a headset inside an outlined speech frame) and a relieved student
 * (inside a soft pastel-blue/mint speech frame).
 */
export default function AboutConversationVector({ className = '' }) {
  const INK = '#0B1B35';
  const COBALT = '#1353B4';
  const MINT = '#4ED7C7';
  const SKY = '#DCEBFF';

  return (
    <svg
      viewBox="0 0 480 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto select-none ${className}`}
      role="img"
      aria-label="Ilustrasi vektor percakapan telekonseling yang hangat antara praktisi dan mahasiswa di Humind"
    >
      {/* Subtle Clean Background */}
      <rect width="480" height="380" rx="22" fill="#FFFFFF" />

      {/* Decorative hand-drawn curly doodle lines & accent ticks */}
      <path
        d="M 358 102 C 384 94, 398 118, 384 126 C 373 132, 370 116, 386 114 C 406 112, 418 134, 414 156"
        stroke={INK}
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 102 252 C 74 260, 62 288, 78 298 C 90 305, 96 289, 80 286 C 58 282, 48 308, 62 328"
        stroke={INK}
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M 342 54 L 348 40" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 355 58 L 366 49" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 358 69 L 369 68" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="114" cy="336" r="4" fill={MINT} />
      <circle cx="404" cy="182" r="3.5" fill={COBALT} opacity="0.35" />

      {/* ── Top-Left: Practitioner Speech Bubble Frame ── */}
      <g>
        {/* Outlined speech bubble with tail */}
        <path
          d="M 86 92 H 236 Q 260 92 260 116 V 188 Q 260 212 236 212 H 112 L 88 232 L 94 212 H 86 Q 62 212 62 188 V 116 Q 62 92 86 92 Z"
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />

        {/* Hair Bun */}
        <circle cx="122" cy="86" r="24" fill={INK} />

        {/* Practitioner Shoulders */}
        <path
          d="M 88 212 C 94 184, 122 174, 158 174 C 194 174, 218 184, 224 212"
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Collar arc */}
        <path
          d="M 134 174 Q 155 194 176 174"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="#FFFFFF"
        />

        {/* Neck */}
        <rect x="141" y="158" width="28" height="20" fill="#FFFFFF" />
        <path d="M 140 160 V 178 M 170 160 V 178" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />

        {/* Back hair behind head */}
        <path
          d="M 110 128 C 102 96, 134 68, 174 74 C 212 80, 232 104, 222 132 C 216 146, 200 154, 186 154 H 124 Z"
          fill={INK}
        />

        {/* Face */}
        <path
          d="M 122 122 C 120 148, 136 168, 160 168 C 186 168, 200 148, 198 122 C 196 102, 180 94, 158 96 C 136 98, 124 108, 122 122 Z"
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />

        {/* Soft Bangs Overlay */}
        <path
          d="M 118 124 C 126 116, 140 112, 150 119 C 158 106, 174 102, 186 112 C 196 116, 202 124, 203 130 C 212 114, 202 86, 170 84 C 138 82, 114 98, 118 124 Z"
          fill={INK}
        />

        {/* Headset Band */}
        <path
          d="M 115 130 C 115 92, 142 78, 168 82 C 194 86, 208 106, 206 132"
          stroke={MINT}
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Left Ear Cup */}
        <ellipse cx="114" cy="138" rx="15" ry="18" fill={MINT} stroke="#FFFFFF" strokeWidth="2.2" />
        <ellipse cx="111" cy="138" rx="6" ry="10" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
        {/* Right Ear Cup */}
        <ellipse cx="204" cy="136" rx="8.5" ry="16" fill={MINT} stroke="#FFFFFF" strokeWidth="1.8" />
        {/* Mic Boom */}
        <path
          d="M 205 148 Q 204 166 184 168"
          stroke={MINT}
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="182" cy="168" r="3.8" fill={MINT} />

        {/* Attentive Warm Eyes & Smile */}
        <path d="M 149 124 Q 154 121 159 123" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <path d="M 173 122 Q 178 119 183 121" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        <circle cx="155" cy="131" r="2.7" fill={INK} />
        <circle cx="177" cy="129" r="2.7" fill={INK} />
        {/* Nose */}
        <path d="M 168 131 L 172 141 L 166 142" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Gentle listening smile */}
        <path d="M 157 151 Q 166 156 173 149" stroke={INK} strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </g>

      {/* ── Floating Cobalt Badge (50 mnt) ── */}
      <g>
        <rect x="246" y="62" width="100" height="46" rx="15" fill={COBALT} />
        <path d="M 262 108 L 253 119 L 274 108 Z" fill={COBALT} />
        <text
          x="296"
          y="91"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="16"
          fontWeight="700"
          fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
        >
          50 mnt
        </text>
      </g>

      {/* ── Bottom-Right: Student Speech Bubble Frame ── */}
      <g>
        {/* Filled Soft Sky-Blue Speech Bubble with tail */}
        <path
          d="M 224 202 H 394 Q 418 202 418 226 V 302 Q 418 326 394 326 H 386 L 398 346 L 372 326 H 224 Q 200 326 200 302 V 226 Q 200 202 224 202 Z"
          fill={SKY}
        />

        {/* Student Shoulders inside bubble */}
        <path
          d="M 250 326 C 258 296, 286 286, 316 286 C 350 286, 378 298, 386 326"
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Shirt color block (Cobalt accent) */}
        <path
          d="M 253 326 C 261 299, 288 289, 316 289 C 348 289, 375 300, 383 326 Z"
          fill={COBALT}
          opacity="0.14"
        />
        {/* Collar */}
        <path
          d="M 294 287 Q 314 302 334 287"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="#FFFFFF"
        />

        {/* Neck */}
        <rect x="300" y="264" width="28" height="26" fill="#FFFFFF" />
        <path d="M 299 266 V 289 M 329 266 V 289" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />

        {/* Hair Back */}
        <path
          d="M 278 214 C 272 178, 304 156, 344 164 C 378 172, 388 202, 378 232 C 372 246, 360 256, 346 258 L 288 242 Z"
          fill={INK}
        />

        {/* Left Ear */}
        <ellipse cx="279" cy="236" rx="9" ry="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
        <path d="M 278 233 Q 281 236 278 240" stroke={INK} strokeWidth="1.8" strokeLinecap="round" fill="none" />

        {/* Face */}
        <path
          d="M 282 222 C 278 250, 294 274, 320 274 C 346 274, 362 252, 360 224 C 358 198, 340 190, 316 194 C 294 198, 284 208, 282 222 Z"
          fill="#FFFFFF"
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />

        {/* Right Ear */}
        <ellipse cx="362" cy="238" rx="9" ry="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
        <path d="M 362 234 Q 359 238 362 242" stroke={INK} strokeWidth="1.8" strokeLinecap="round" fill="none" />

        {/* Hair Forehead Sweep */}
        <path
          d="M 281 224 C 292 214, 302 206, 312 212 C 324 204, 342 204, 362 222 C 368 196, 352 174, 322 174 C 292 174, 274 196, 281 224 Z"
          fill={INK}
        />

        {/* Relieved Happy Face looking gently toward counselor */}
        <path d="M 299 224 Q 305 220 311 223" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
        <path d="M 326 225 Q 332 223 338 227" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="305" cy="232" r="2.8" fill={INK} />
        <circle cx="331" cy="234" r="2.8" fill={INK} />
        {/* Nose */}
        <path d="M 317 233 L 311 243 L 318 245" stroke={INK} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        {/* Warm smile */}
        <path d="M 307 254 Q 317 261 326 254" stroke={INK} strokeWidth="2.3" strokeLinecap="round" fill="none" />

        {/* Hand peeking gently over bottom edge of speech bubble */}
        <g>
          <path
            d="M 214 326 C 214 313, 224 308, 232 311 C 234 304, 246 303, 250 310 C 254 305, 265 307, 267 315 C 272 314, 279 318, 279 326 Z"
            fill="#FFFFFF"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M 232 311 C 233 317, 234 321, 235 324 M 250 310 C 251 316, 252 320, 253 324 M 266 315 C 267 319, 268 322, 268 325"
            stroke={INK}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </g>
    </svg>
  );
}
