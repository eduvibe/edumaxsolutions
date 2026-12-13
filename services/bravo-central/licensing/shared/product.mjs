// One product identifier shared by the vendor, the school and the offline key, so a
// chain cannot be replayed between installations. Kept out of core.mjs to avoid an
// import cycle: the school's gate must be able to verify an offline key locally.
export const PRODUCT = 'school-lan-studio/local-only/v1';
