import { useEffect, useState } from 'react';
import { Compass, Mail, MapPin, Phone, Target } from 'lucide-react';
import { fetchOrganizationProfile } from '../../lib/dataService';
import type { OrganizationProfile } from '../../types/database';

export function ProfilePage() {
  const [profile, setProfile] = useState<OrganizationProfile | null>(null);

  useEffect(() => {
    fetchOrganizationProfile().then(setProfile);
  }, []);

  if (!profile) {
    return (
      <div className="w-full px-[2cm] py-12 text-sm text-[var(--text-secondary)]">
        Memuat profil organisasi...
      </div>
    );
  }

  return (
    <div className="w-full px-[2cm] py-10 space-y-10">
      <header className="glass-panel rounded-3xl p-8 sm:p-10 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-widest text-[#9E1B45] dark:text-[#64C9D8]">
          Profil Organisasi
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold">{profile.name}</h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)]">{profile.campus_name}</p>
        <p className="text-sm sm:text-base leading-relaxed pt-2">{profile.history}</p>
      </header>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="glass-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#9E1B45] dark:text-[#64C9D8]">
            <Compass className="w-5 h-5" />
            <h2 className="font-display text-xl font-bold">Visi</h2>
          </div>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{profile.vision}</p>
        </section>

        <section className="glass-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#9E1B45] dark:text-[#64C9D8]">
            <Target className="w-5 h-5" />
            <h2 className="font-display text-xl font-bold">Misi</h2>
          </div>
          <ol className="list-decimal list-inside space-y-2 text-sm text-[var(--text-secondary)]">
            {profile.missions.map((mission, idx) => (
              <li key={idx} className="leading-relaxed">
                {mission}
              </li>
            ))}
          </ol>
        </section>
      </div>

      {profile.core_values.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold">Nilai Utama</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {profile.core_values.map((val, idx) => (
              <div key={idx} className="glass-card rounded-2xl p-5 space-y-2">
                <h3 className="font-display font-bold text-base">{val.title}</h3>
                <p className="text-sm text-[var(--text-secondary)]">{val.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="glass-panel rounded-2xl p-6 grid sm:grid-cols-3 gap-4 text-sm">
        <div className="flex items-start gap-3">
          <MapPin className="w-4 h-4 mt-0.5 text-[#9E1B45] dark:text-[#64C9D8] shrink-0" />
          <span>{profile.address}</span>
        </div>
        <div className="flex items-center gap-3">
          <Mail className="w-4 h-4 text-[#9E1B45] dark:text-[#64C9D8] shrink-0" />
          <span>{profile.email}</span>
        </div>
        <div className="flex items-center gap-3">
          <Phone className="w-4 h-4 text-[#9E1B45] dark:text-[#64C9D8] shrink-0" />
          <span>{profile.phone}</span>
        </div>
      </section>
    </div>
  );
}
