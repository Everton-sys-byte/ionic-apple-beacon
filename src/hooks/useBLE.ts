import { BleClient, ScanResult } from "@capacitor-community/bluetooth-le"
import { useState, useRef } from "react";
import { Buffer } from "buffer"

export interface Beacon {
    id: string
    name: string
    distance: number
    rssi: number
    macAddress: string
}

const createKalmanFilter = (): {
    estimatedValue: number | null;
    errorCovariance: number;
    processNoise: number;
    measurementNoise: number;
    update: (measurement: number) => number | null;
} => {
    return {
        estimatedValue: null,
        errorCovariance: 1,
        processNoise: 1,
        measurementNoise: 2,
        update(measurement: number) {
            if (this.estimatedValue === null) {
                this.estimatedValue = measurement;
                return this.estimatedValue;
            }

            this.errorCovariance += this.processNoise;
            const kalmanGain = this.errorCovariance / (this.errorCovariance + this.measurementNoise);
            this.estimatedValue += kalmanGain * (measurement - this.estimatedValue);
            this.errorCovariance *= (1 - kalmanGain);
            return this.estimatedValue;
        }
    };
}

const toHex = (array: Uint8Array): string => {
    return Array.from(array)
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('');
};

// 👉 Função para calcular distância
const calculateDistance = (rssi: number, txPower: number = -59, n: number = 2): number => {
    if (rssi === 0) return -1;
    const ratio = (txPower - rssi) / (10 * n);
    return parseFloat(Math.pow(10, ratio).toFixed(2));
};

const useBLE = () => {
    const [beacons, setBeacons] = useState<Beacon[]>([]);
    const kalmanFilters = useRef<{ [key: string]: ReturnType<typeof createKalmanFilter> }>({});

    const scanBeaconDevices = async () => {
        try {
            await BleClient.initialize();

            await BleClient.requestLEScan(
                {
                    allowDuplicates: true,
                    scanMode: 2
                },
                (result: ScanResult) => {
                    const scanRecordView = result.manufacturerData?.[0x004C];
                    const scanRecord = scanRecordView ? toHex(new Uint8Array(scanRecordView.buffer)) : null;
                    let proximityUuid = null;
                    let major = null;
                    let minor = null;
                    let beaconTxPower = null;

                    if (scanRecord && scanRecord.length >= 46) {
                        const uuid = scanRecord.substring(4, 36);
                        proximityUuid = `${uuid.substring(0, 8)}-${uuid.substring(8, 12)}-${uuid.substring(12, 16)}-${uuid.substring(16, 20)}-${uuid.substring(20)}`;
                        major = parseInt(scanRecord.substring(36, 40), 16);
                        minor = parseInt(scanRecord.substring(40, 44), 16);
                        beaconTxPower = parseInt(scanRecord.substring(44, 46), 16) - 256;

                        const scannedBeacon: Beacon = {
                            id: result.device.deviceId,
                            name: result.localName ?? "Localname not available",
                            distance: 0,
                            macAddress: result.device.deviceId,
                            rssi: result.rssi ?? -100
                        };

                        // Inicializa filtro de Kalman se necessário
                        if (!kalmanFilters.current[scannedBeacon.macAddress]) {
                            kalmanFilters.current[scannedBeacon.macAddress] = createKalmanFilter();
                        }

                        const filteredRssi = kalmanFilters.current[scannedBeacon.macAddress].update(scannedBeacon.rssi) ?? -100;
                        scannedBeacon.rssi = filteredRssi;
                        scannedBeacon.distance = calculateDistance(filteredRssi, beaconTxPower ?? -59);

                        if (proximityUuid === 'ad0938c6-41c2-46c3-bae9-7b677e252631') {
                            setBeacons((prevBeacons) => {
                                const index = prevBeacons.findIndex((b) => b.name === scannedBeacon.name);
                                if (index === -1) {
                                    return [...prevBeacons, scannedBeacon];
                                }

                                const updated = [...prevBeacons];
                                updated[index] = {
                                    ...updated[index],
                                    rssi: scannedBeacon.rssi,
                                    distance: scannedBeacon.distance
                                };

                                return updated;
                            });
                        }
                    }
                }
            );
        } catch (err) {
            console.log('Erro no BLE: ', err);
        }
    };

    return { beacons, scanBeaconDevices };
};

export default useBLE;
