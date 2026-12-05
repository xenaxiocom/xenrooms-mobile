// The open company: Rooms' stack from the package (channels and conversations, then one of
// them), with the company's mark in the list's header — a tap opens the companies (the
// others' news as a red count).
import { RoomsStack, useRoomsI18n } from '@xenaxio/rooms-native';
import { useState } from 'react';
import { Pressable } from 'react-native';
import type { Account } from '../account';
import { CompanyMark } from '../CompanyMark';
import { clientOf, useCompanies } from '../companies';
import { CompanyRail } from './CompanyRail';

export function Home({ account }: { account: Account }) {
  const { t } = useRoomsI18n();
  const counts = useCompanies((s) => s.counts);
  const activeId = useCompanies((s) => s.activeId);
  const [rail, setRail] = useState(false);
  const others = Object.entries(counts).reduce((n, [id, c]) => (id === activeId ? n : n + c), 0);

  return (
    <RoomsStack
      client={clientOf(account)}
      host={{ origin: account.origin, token: account.token }}
      title={account.company}
      headerLeft={() => (
        <Pressable onPress={() => setRail(true)} accessibilityRole="button" accessibilityLabel={t('app.open_companies')} hitSlop={8}>
          <CompanyMark account={account} size={30} count={others} />
        </Pressable>
      )}
    >
      <CompanyRail visible={rail} onClose={() => setRail(false)} />
    </RoomsStack>
  );
}
