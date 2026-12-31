import React from 'react';
import logo from '../picture/logo.png';

export default function Overview() {
  return (
    <div className="flex min-h-[calc(100dvh-11rem)] w-full items-center justify-center">
      <img
        src={logo}
        onError={event => { if (!event.currentTarget.src.endsWith('/logo.png')) event.currentTarget.src = '/logo.png'; }}
        alt="KL University logo"
        className="erp-home-logo block h-auto w-48 max-w-full shrink-0 object-contain sm:w-64 lg:w-80"
      />
    </div>
  );
}
