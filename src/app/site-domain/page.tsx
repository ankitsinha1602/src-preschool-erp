'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/lib/firebase/config';
import { DEMO_SCHOOLS } from '@/lib/demo-data';
import { SchoolMiniSite } from '@/components/SchoolMiniSite';
import { School } from '@/types/saas';

function SiteByDomainInner() {
  const searchParams = useSearchParams();
  const host = (searchParams.get('host') || '').toLowerCase();

  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (isFirebaseConfigured && db && host) {
        try {
          const q = query(
            collection(db, 'schools'),
            where('customDomain', '==', host),
            limit(1)
          );
          const snap = await getDocs(q);
          if (!snap.empty && active) {
            const d = snap.docs[0];
            setSchool({ id: d.id, ...d.data() } as School);
            setLoading(false);
            return;
          }
        } catch {
          // fallback below
        }
      }
      const fallback =
        DEMO_SCHOOLS.find((s) => s.customDomain === host) || DEMO_SCHOOLS[0];
      if (active) {
        setSchool(fallback);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [host]);

  if (loading || !school) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading school website...
      </div>
    );
  }

  return <SchoolMiniSite school={school} />;
}

export default function SiteByDomainPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading school website...
        </div>
      }
    >
      <SiteByDomainInner />
    </Suspense>
  );
}
