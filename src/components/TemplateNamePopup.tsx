import React from 'react';
interface TemplateNamePopupProps {
  showTemplateNamePopup: boolean;
  setShowTemplateNamePopup: (show: boolean) => void;
  newTemplateName: string;
  setNewTemplateName: (name: string) => void;
  confirmTemplateName: () => void;
}
const TemplateNamePopup: React.FC<TemplateNamePopupProps> = ({ showTemplateNamePopup, setShowTemplateNamePopup, newTemplateName, setNewTemplateName, confirmTemplateName }) => {
  if (!showTemplateNamePopup) return null;
  return (
    <div style={{
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      background: 'white',
      padding: '20px',
      borderRadius: '10px',
      boxShadow: '0 0 10px rgba(0,0,0,0.5)',
      zIndex: 2000, // Match CSS
      maxWidth: '300px',
      width: '80%',
      overflow: 'auto'
    }}>
      <h2>Name Your Template</h2>
      <input
        type="text"
        value={newTemplateName}
        onChange={(e) => setNewTemplateName(e.target.value)}
        placeholder="e.g., Basic Template"
        style={{ padding: '5px', marginBottom: '10px', width: '100%' }}
      />
      <button onClick={confirmTemplateName} style={{ padding: '5px 10px', width: '100%' }}>Save</button>
      <button onClick={() => setShowTemplateNamePopup(false)} style={{ marginTop: '10px', padding: '5px 10px', width: '100%' }}>Cancel</button>
    </div>
  );
};
export default TemplateNamePopup;