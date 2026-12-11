import React from 'react';
/* eslint-disable @next/next/no-img-element -- shared shell ships as a standalone dashboard bundle */
export function Wordmark({ logo }) {
  return (
    <span className="wordmark">
      <img
        src={logo || '/media/icon-512.png'}
        alt="Bravo Central logo"
        draggable="false"
        width="32"
        height="32"
      />
      Bravo Central
    </span>
  );
}
