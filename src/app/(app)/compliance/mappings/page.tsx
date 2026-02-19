import { ControlMappingMatrix } from '@/components/compliance/control-mapping-matrix';

export default function ComplianceMappingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Control Mappings</h1>
        <p className="text-muted-foreground">Map compliance controls to policies and track coverage status.</p>
      </div>
      <ControlMappingMatrix />
    </div>
  );
}
