import { useState } from 'react';
import { useStudioStore } from './hooks/useStudioStore';
import { StudioScreen } from './screens/StudioScreen';
import { TemplateSelectionScreen } from './screens/TemplateSelectionScreen';
import { VoiceOverStudioScreen } from './screens/VoiceOverStudioScreen';

type StudioRoute = 'templates' | 'studio' | 'voiceover';

export function App() {
  const [routeStack, setRouteStack] = useState<StudioRoute[]>(['templates']);
  const currentRoute = routeStack[routeStack.length - 1] ?? 'templates';

  const store = useStudioStore();

  const navigateTo = (next: StudioRoute) => {
    setRouteStack((prev) => {
      if (prev[prev.length - 1] === next) return prev;
      return [...prev, next];
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const popBack = () => {
    setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['templates']));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetToTemplates = () => {
    setRouteStack(['templates']);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentRoute === 'templates') {
    return (
      <TemplateSelectionScreen
        templates={store.templates}
        selectedTemplate={store.formState.selectedTemplate}
        onSelectTemplate={(template) => store.selectTemplate(template, true)}
        onContinueToStudio={() => navigateTo('studio')}
        onOpenVoiceOverStudio={() => navigateTo('voiceover')}
      />
    );
  }

  if (currentRoute === 'voiceover') {
    return (
      <VoiceOverStudioScreen
        formState={store.formState}
        voiceOverState={store.voiceOverState}
        onUpdateField={store.updateField}
        onRefreshCopyFromTemplate={store.refreshVoiceoverCopyFromTemplate}
        onGenerateAiCopy={() => {
          void store.generateVoiceoverCopyWithAi();
        }}
        onGenerateAudioFile={() => {
          void store.generateVoiceoverAudioFile();
        }}
        onSaveAudioToDevice={store.saveVoiceoverAudioToDevice}
        onShareAudio={() => {
          void store.shareVoiceoverAudio();
        }}
        onNavigateBack={popBack}
        onChangeTemplate={resetToTemplates}
      />
    );
  }

  return (
    <StudioScreen
      formState={store.formState}
      productionState={store.productionState}
      allStyles={store.allStyles}
      onUpdateField={store.updateField}
      onAddImages={(files) => {
        void store.addImages(files);
      }}
      onRemoveImage={store.removeImage}
      onGenerateVideo={store.generateVideo}
      onCancelGeneration={store.cancelGeneration}
      onSaveVideoToDevice={store.saveCompletedVideoToDevice}
      onShareVideo={() => {
        void store.shareCompletedVideo();
      }}
      onChangeTemplate={popBack}
      onOpenVoiceOverStudio={() => navigateTo('voiceover')}
    />
  );
}

export default App;
