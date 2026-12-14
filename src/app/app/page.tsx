'use client';

import React, { useState } from 'react';
import { AppShell, NavTab } from '@/components/AppShell';
import { AuthGate } from '@/components/AuthGate';
import { OverviewView } from '@/components/views/OverviewView';
import { EnquiriesView } from '@/components/views/EnquiriesView';
import { StudentsView } from '@/components/views/StudentsView';
import { AttendanceView } from '@/components/views/AttendanceView';
import { DiaryView } from '@/components/views/DiaryView';
import { MilestonesView } from '@/components/views/MilestonesView';
import { FeesView } from '@/components/views/FeesView';
import { NoticesView } from '@/components/views/NoticesView';
import { MessagesView } from '@/components/views/MessagesView';
import { WebsiteView } from '@/components/views/WebsiteView';
import { UsersView } from '@/components/views/UsersView';
import { VisitorsView } from '@/components/views/VisitorsView';
import { InventoryView } from '@/components/views/InventoryView';

export default function AppDashboardPage() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');

  return (
    <AuthGate>
      <AppShell activeTab={activeTab} onTabChange={setActiveTab}>
        {activeTab === 'overview' && <OverviewView onNavigate={setActiveTab} />}
        {activeTab === 'enquiries' && <EnquiriesView />}
        {activeTab === 'students' && <StudentsView />}
        {activeTab === 'attendance' && <AttendanceView />}
        {activeTab === 'visitors' && <VisitorsView />}
        {activeTab === 'diary' && <DiaryView />}
        {activeTab === 'milestones' && <MilestonesView />}
        {activeTab === 'fees' && <FeesView />}
        {activeTab === 'inventory' && <InventoryView />}
        {activeTab === 'notices' && <NoticesView />}
        {activeTab === 'messages' && <MessagesView />}
        {activeTab === 'website' && <WebsiteView />}
        {activeTab === 'users' && <UsersView />}
      </AppShell>
    </AuthGate>
  );
}
