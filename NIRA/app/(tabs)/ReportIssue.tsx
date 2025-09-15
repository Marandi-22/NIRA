import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
  Platform,
  ActivityIndicator
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { GeoPoint } from 'firebase/firestore';
import { useAuth } from '@/contexts/AuthContext';
import { FirebaseService, IssueCategory, Priority, Department, IssueStatus } from '@/services/firebase';

export default function ReportIssue() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IssueCategory>(IssueCategory.OTHER);
  const [priority, setPriority] = useState<Priority>(Priority.MEDIUM);
  const [address, setAddress] = useState('');
  const [ward, setWard] = useState('');
  const [pincode, setPincode] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [location, setLocation] = useState<GeoPoint | null>(null);

  // Location permissions and fetching
  useEffect(() => {
    getLocationPermission();
  }, []);

  const getLocationPermission = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      getCurrentLocation();
    }
  };

  const getCurrentLocation = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({});
      setLocation(new GeoPoint(location.coords.latitude, location.coords.longitude));

      // Reverse geocoding to get address
      const [address] = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (address) {
        setAddress(`${address.name || ''} ${address.street || ''}, ${address.city || ''}`);
        setPincode(address.postalCode || '');
        // You can implement ward detection based on coordinates
        setWard(detectWard(location.coords.latitude, location.coords.longitude));
      }
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const detectWard = (lat: number, lng: number): string => {
    // Implement ward detection logic based on coordinates
    // For now, return a placeholder
    return 'Ward-' + Math.floor(Math.random() * 100 + 1);
  };

  const getDepartmentByCategory = (category: IssueCategory): Department => {
    const categoryDepartmentMap: Record<IssueCategory, Department> = {
      [IssueCategory.POTHOLE]: Department.PWD,
      [IssueCategory.GARBAGE]: Department.HEALTH,
      [IssueCategory.STREETLIGHT]: Department.ELECTRICAL,
      [IssueCategory.WATER_SUPPLY]: Department.WATER,
      [IssueCategory.DRAINAGE]: Department.PWD,
      [IssueCategory.TRAFFIC]: Department.TRAFFIC,
      [IssueCategory.NOISE_POLLUTION]: Department.ENVIRONMENT,
      [IssueCategory.ILLEGAL_CONSTRUCTION]: Department.PWD,
      [IssueCategory.OTHER]: Department.PWD
    };
    return categoryDepartmentMap[category];
  };

  const pickImage = async () => {
    if (photos.length >= 3) {
      Alert.alert('Limit Reached', 'You can upload maximum 3 photos');
      return;
    }

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Permission to access camera roll is required!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotos([...photos, result.assets[0].uri]);
    }
  };

  const takePhoto = async () => {
    if (photos.length >= 3) {
      Alert.alert('Limit Reached', 'You can upload maximum 3 photos');
      return;
    }

    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Permission to access camera is required!');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotos([...photos, result.assets[0].uri]);
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    setPhotos(newPhotos);
  };

  const validateForm = (): boolean => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter issue title');
      return false;
    }
    if (!description.trim()) {
      Alert.alert('Error', 'Please enter issue description');
      return false;
    }
    if (!address.trim()) {
      Alert.alert('Error', 'Please provide location details');
      return false;
    }
    if (!location) {
      Alert.alert('Error', 'Location coordinates are required');
      return false;
    }
    if (photos.length === 0) {
      Alert.alert('Error', 'Please add at least one photo');
      return false;
    }
    return true;
  };

  const uploadPhotos = async (): Promise<string[]> => {
    const uploadPromises = photos.map(async (photoUri, index) => {
      try {
        const response = await fetch(photoUri);
        const blob = await response.blob();
        const fileName = `${user?.uid}_${Date.now()}_${index}`;
        return await FirebaseService.uploadPhoto(blob, fileName);
      } catch (error) {
        console.error('Photo upload error:', error);
        throw error;
      }
    });

    return await Promise.all(uploadPromises);
  };

  const submitIssue = async () => {
    if (!validateForm() || !user) return;

    setLoading(true);
    try {
      // Upload photos first
      const photoUrls = await uploadPhotos();

      // Create issue object
      const issueData = {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status: IssueStatus.REPORTED,
        location: {
          address: address.trim(),
          coordinates: location!,
          ward: ward.trim(),
          pincode: pincode.trim()
        },
        reportedBy: user.uid,
        photos: photoUrls,
        department: getDepartmentByCategory(category),
        tags: generateTags()
      };

      const issueId = await FirebaseService.reportIssue(issueData);

      Alert.alert(
        'Success!',
        `Issue reported successfully!\nIssue ID: #${issueId}\n\nYou've earned 10 civic points!`,
        [{ text: 'OK', onPress: resetForm }]
      );

    } catch (error) {
      console.error('Error submitting issue:', error);
      Alert.alert('Error', 'Failed to submit issue. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generateTags = (): string[] => {
    const tags = [category, ward.toLowerCase(), pincode];
    if (priority === Priority.URGENT) tags.push('urgent');
    return tags.filter(Boolean);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory(IssueCategory.OTHER);
    setPriority(Priority.MEDIUM);
    setAddress('');
    setWard('');
    setPincode('');
    setPhotos([]);
    getCurrentLocation(); // Refresh location
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Report an Issue</Text>
        <Text style={styles.subtitle}>Help make your community better</Text>
      </View>

      <View style={styles.form}>
        {/* Issue Title */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Issue Title *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Brief title for the issue"
            maxLength={100}
          />
        </View>

        {/* Category */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Category *</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={category}
              onValueChange={setCategory}
              style={styles.picker}
            >
              <Picker.Item label="Select Category" value="" />
              <Picker.Item label="🕳️ Pothole" value={IssueCategory.POTHOLE} />
              <Picker.Item label="🗑️ Garbage/Waste" value={IssueCategory.GARBAGE} />
              <Picker.Item label="💡 Street Light" value={IssueCategory.STREETLIGHT} />
              <Picker.Item label="💧 Water Supply" value={IssueCategory.WATER_SUPPLY} />
              <Picker.Item label="🚰 Drainage" value={IssueCategory.DRAINAGE} />
              <Picker.Item label="🚦 Traffic" value={IssueCategory.TRAFFIC} />
              <Picker.Item label="🔊 Noise Pollution" value={IssueCategory.NOISE_POLLUTION} />
              <Picker.Item label="🏗️ Illegal Construction" value={IssueCategory.ILLEGAL_CONSTRUCTION} />
              <Picker.Item label="📋 Other" value={IssueCategory.OTHER} />
            </Picker>
          </View>
        </View>

        {/* Priority */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Priority *</Text>
          <View style={styles.priorityContainer}>
            {Object.values(Priority).map((p) => (
              <TouchableOpacity
                key={p}
                style={[
                  styles.priorityButton,
                  priority === p && styles.priorityButtonActive,
                  p === Priority.URGENT && styles.urgentButton
                ]}
                onPress={() => setPriority(p)}
              >
                <Text style={[
                  styles.priorityText,
                  priority === p && styles.priorityTextActive
                ]}>{p.toUpperCase()}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the issue in detail..."
            multiline
            numberOfLines={4}
            maxLength={500}
          />
          <Text style={styles.charCount}>{description.length}/500</Text>
        </View>

        {/* Location */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Location *</Text>
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholder="Address or landmark"
            multiline
          />
          <View style={styles.locationRow}>
            <TextInput
              style={[styles.input, styles.halfInput]}
              value={ward}
              onChangeText={setWard}
              placeholder="Ward"
            />
            <TextInput
              style={[styles.input, styles.halfInput]}
              value={pincode}
              onChangeText={setPincode}
              placeholder="Pincode"
              keyboardType="numeric"
            />
          </View>
          <TouchableOpacity
            style={styles.locationButton}
            onPress={getCurrentLocation}
          >
            <Text style={styles.locationButtonText}>📍 Use Current Location</Text>
          </TouchableOpacity>
        </View>

        {/* Photos */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Photos * (Max 3)</Text>
          <View style={styles.photoContainer}>
            {photos.map((photo, index) => (
              <View key={index} style={styles.photoWrapper}>
                <Image source={{ uri: photo }} style={styles.photo} />
                <TouchableOpacity
                  style={styles.removePhotoButton}
                  onPress={() => removePhoto(index)}
                >
                  <Text style={styles.removePhotoText}>×</Text>
                </TouchableOpacity>
              </View>
            ))}
            {photos.length < 3 && (
              <View style={styles.addPhotoContainer}>
                <TouchableOpacity style={styles.addPhotoButton} onPress={takePhoto}>
                  <Text style={styles.addPhotoText}>📷</Text>
                  <Text style={styles.addPhotoLabel}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.addPhotoButton} onPress={pickImage}>
                  <Text style={styles.addPhotoText}>🖼️</Text>
                  <Text style={styles.addPhotoLabel}>Gallery</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={submitIssue}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitButtonText}>Report Issue</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          By reporting this issue, you agree to our terms and confirm that the information provided is accurate.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    padding: 20,
    backgroundColor: '#1E3A8A',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#BFDBFE',
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#374151',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FFFFFF',
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  charCount: {
    textAlign: 'right',
    color: '#6B7280',
    fontSize: 12,
    marginTop: 4,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  picker: {
    height: 50,
  },
  priorityContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  priorityButton: {
    flex: 1,
    padding: 12,
    marginHorizontal: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  priorityButtonActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  urgentButton: {
    borderColor: '#DC2626',
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  priorityTextActive: {
    color: '#FFFFFF',
  },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  halfInput: {
    flex: 1,
    marginHorizontal: 5,
  },
  locationButton: {
    marginTop: 10,
    padding: 12,
    backgroundColor: '#EBF4FF',
    borderRadius: 8,
    alignItems: 'center',
  },
  locationButtonText: {
    color: '#1E3A8A',
    fontWeight: '600',
  },
  photoContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  photoWrapper: {
    position: 'relative',
    marginRight: 10,
    marginBottom: 10,
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removePhotoButton: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#DC2626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removePhotoText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  addPhotoContainer: {
    flexDirection: 'row',
  },
  addPhotoButton: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    backgroundColor: '#F9FAFB',
  },
  addPhotoText: {
    fontSize: 24,
  },
  addPhotoLabel: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 2,
  },
  submitButton: {
    backgroundColor: '#1E3A8A',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 20,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  disclaimer: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 16,
  },
});