import React, { useState, useRef } from "react";
import { StyleSheet, Text, View, Button } from "react-native";
import { Camera } from "expo-camera";

export default function App() {
  const [hasPermission, setHasPermission] = useState(null);
  const [result, setResult] = useState("ยังไม่สแกน");
  const cameraRef = useRef(null);

  React.useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === "granted");
    })();
  }, []);

  // 🔥 ฟังก์ชันวิเคราะห์สี
  const analyzeColor = (r, g, b) => {
    // แปลง RGB เป็น logic คร่าวๆ
    if (r > 150 && g < 80 && b < 80) {
      return { status: "Danger", freshness: 10, text: "เน่า (กรด)" };
    }
    if (r > 150 && g < 100 && b > 100) {
      return { status: "Eat Soon", freshness: 50, text: "เริ่มเสีย" };
    }
    if (r < 120 && g < 120 && b > 120) {
      return { status: "Safe", freshness: 90, text: "สด" };
    }
    if (b > 150 && g > 100) {
      return { status: "Eat Soon", freshness: 60, text: "เริ่มเสีย (เบส)" };
    }
    if (g > 150) {
      return { status: "Danger", freshness: 5, text: "เน่า (เบส)" };
    }

    return { status: "Unknown", freshness: 0, text: "ไม่สามารถวิเคราะห์ได้" };
  };

  // 📸 ถ่ายภาพ + วิเคราะห์
  const takePicture = async () => {
    if (cameraRef.current) {
      const photo = await cameraRef.current.takePictureAsync({
        base64: true,
      });

      // 🔥 MOCK: ใช้ค่าเฉลี่ยสี (ในของจริงต้องใช้ image processing)
      const r = 180;
      const g = 50;
      const b = 50;

      const analysis = analyzeColor(r, g, b);

      setResult(
        `สถานะ: ${analysis.status}\nความสด: ${analysis.freshness}%\n${analysis.text}`
      );
    }
  };

  if (hasPermission === null) return <View />;
  if (hasPermission === false) return <Text>No access to camera</Text>;

  return (
    <View style={styles.container}>
      <Camera style={styles.camera} ref={cameraRef} />
      <Button title="สแกนความสด" onPress={takePicture} />
      <Text style={styles.result}>{result}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  camera: { flex: 4 },
  result: {
    flex: 1,
    fontSize: 18,
    textAlign: "center",
    marginTop: 10,
  },
});