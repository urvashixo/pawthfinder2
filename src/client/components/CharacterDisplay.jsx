import React, { useState, useEffect, memo } from 'react';
import PropTypes from 'prop-types';
import './CharacterDisplay.css';

const CharacterDisplay = memo(({ gameState = 'neutral' }) => {
  const [currentImage, setCurrentImage] = useState('/src/media/neutralpf.png');
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Image mappings for different game states
  const imageMap = {
    neutral: './src/media/neutralpf.png',
    sad: './src/media/sadpf.png',
    happyish: './src/media/happyishpf.png',
    happy: './src/media/happypf.png'
  };

  useEffect(() => {
    const newImage = imageMap[gameState] || imageMap.neutral;
    
    if (newImage !== currentImage) {
      setIsTransitioning(true);
      
      // Change image after fade out
      const changeTimer = setTimeout(() => {
        setCurrentImage(newImage);
        setIsTransitioning(false);
      }, 150);

      // Auto-revert to neutral after 3 seconds for non-neutral states
      if (gameState !== 'neutral') {
        const revertTimer = setTimeout(() => {
          setCurrentImage(imageMap.neutral);
        }, 3000);

        return () => {
          clearTimeout(changeTimer);
          clearTimeout(revertTimer);
        };
      }

      return () => clearTimeout(changeTimer);
    }
  }, [gameState, currentImage, imageMap]);

  return (
    <div className="character-display">
      <div className={`character-container ${gameState}`}>
        <img
          src={currentImage}
          alt="Pawthfinder Character"
          className={`character-image ${isTransitioning ? 'transitioning' : ''}`}
          onError={(e) => {
            console.warn('Failed to load character image:', currentImage);
            e.target.src = './src/media/neutralpf.png';
          }}
        />
      </div>
    </div>
  );
});

CharacterDisplay.propTypes = {
  gameState: PropTypes.oneOf(['neutral', 'sad', 'happyish', 'happy'])
};

CharacterDisplay.displayName = 'CharacterDisplay';

export default CharacterDisplay;