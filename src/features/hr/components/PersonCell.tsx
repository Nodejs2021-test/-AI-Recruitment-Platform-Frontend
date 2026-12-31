/** Name with contact details below it, for table rows. */
export const PersonCell = ({ name, details }: { name: string; details: string }) => (
  <div>
    <div className="font-medium">{name}</div>
    <div className="text-xs text-muted-foreground">{details}</div>
  </div>
);
