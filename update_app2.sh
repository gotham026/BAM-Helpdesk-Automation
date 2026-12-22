sed -i "s/import { DashboardView/import { CommandPalette } from '.\/components\/CommandPalette';\nimport { DashboardView/" src/App.tsx
sed -i "s/const \[selectedTicketDetails, setSelectedTicketDetails\]/const [isCmdOpen, setIsCmdOpen] = useState(false);\n  const [selectedTicketDetails, setSelectedTicketDetails]/" src/App.tsx
sed -i "s/<Header systemMode={systemMode}/<button id=\"cmd-trigger\" onClick={() => setIsCmdOpen(true)} className=\"hidden\" \/>\n        <Header systemMode={systemMode} onOpenCommandPalette={() => setIsCmdOpen(true)}/" src/App.tsx
sed -i "s/<\/div>\n      {selectedTicketDetails/<CommandPalette isOpen={isCmdOpen} onClose={() => setIsCmdOpen(false)} onNavigate={(t) => { setCurrentTab(t); setIsCmdOpen(false); }} \/>\n      <\/div>\n      {selectedTicketDetails/" src/App.tsx
sh update_app2.sh
