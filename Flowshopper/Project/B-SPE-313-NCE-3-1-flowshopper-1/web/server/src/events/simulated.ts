// Sessions simulées (issue #30, CONTRACT.md section 3) : le simulateur de trafic n'utilise que les comptes V-S0001…
// Leurs événements sont toujours marqués « simulated », même si le navigateur ne l'a pas fait,
// pour qu'ils ne se mélangent jamais aux vraies sessions dans le back-office.
export const isSimulatorAccount = (villagerId: string | null | undefined) => !!villagerId && /^V-S\d{4,}$/.test(villagerId);
