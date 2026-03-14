'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Bypass login - go directly to dashboard overview
    router.push('/dashboard/overview');
  }, [router]);

  return null;
}
