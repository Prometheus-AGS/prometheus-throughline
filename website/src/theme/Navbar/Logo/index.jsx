import React from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';

export default function NavbarLogo() {
  const image = useBaseUrl('/img/knowme.svg');
  return (
    <Link className="navbar__brand" to="/" aria-label="KnowMe Throughline home">
      <img src={image} alt="" width="36" height="36" />
      <span className="knowme-wordmark">Know<span>Me</span></span>
    </Link>
  );
}
