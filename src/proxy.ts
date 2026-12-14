import { NextRequest, NextResponse } from 'next/server';

const ROOT_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  process.env.NEXT_PUBLIC_ROOT_DOMAIN || '',
]);

export function proxy(req: NextRequest) {
  const hostHeader = req.headers.get('host') || '';
  const hostname = hostHeader.split(':')[0].toLowerCase().replace(/^www\./, '');

  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/app') ||
    pathname.startsWith('/site')
  ) {
    return NextResponse.next();
  }

  if (hostname && !ROOT_HOSTS.has(hostname) && pathname === '/') {
    const url = req.nextUrl.clone();
    url.pathname = '/site-domain';
    url.searchParams.set('host', hostname);
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
