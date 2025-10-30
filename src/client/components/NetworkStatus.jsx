import React, { useState, useEffect } from 'react';
import UserFeedback from './UserFeedback';

const NetworkStatus = ({ children, onNetworkChange = null }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOfflineMessage, setShowOfflineMessage] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowOfflineMessage(false);
      if (onNetworkChange) {
        onNetworkChange(true);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowOfflineMessage(true);
      if (onNetworkChange) {
        onNetworkChange(false);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [onNetworkChange]);

  return (
    <>
      {showOfflineMessage && !isOnline && (
        <div className="network-status-banner">
          <UserFeedback
            type="offline"
            message="You're currently offline. Some features may not work properly."
            onDismiss={() => setShowOfflineMessage(false)}
            autoHide={false}
          />
        </div>
      )}
      {children}
    </>
  );
};

export default NetworkStatus;