import { IonContent, IonHeader, IonItem, IonLabel, IonPage, IonText, IonTitle, IonToolbar } from '@ionic/react';
import './Home.css';
import useBLE from '../hooks/useBLE';
import { useEffect } from 'react';

const Home: React.FC = () => {
  const { beacons, scanBeaconDevices } = useBLE();

  // ao iniciar o app
  useEffect(() => {
    scanBeaconDevices()
  }, [])

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle className='ion-text-center'>MR Ativos</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {beacons.map((beacon, index) => {
          return (
            <IonItem key={index}>
              <IonLabel>
                <h2>{beacon.name}</h2>
                <p>{beacon.id ?? "Sem id"}</p>
                <p>Rssi: {beacon.rssi}</p>
                <p>Distância: {beacon.distance.toFixed(2)}m</p>
              </IonLabel>
            </IonItem>
          )
        })}
      </IonContent>
    </IonPage>
  );
};

export default Home;
