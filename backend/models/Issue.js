import mongoose from 'mongoose';

const issueSchema = new mongoose.Schema({
  image: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Pothole', 'Garbage', 'Streetlight', 'Water Leak', 'Other']
  },
  description: {
    type: String,
    required: true
  },
  location: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true }
  },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Resolved'],
    default: 'Pending'
  },
  department: {
    type: String,
    default: function() {
      const deptMap = {
        'Pothole': 'Road Department',
        'Garbage': 'Municipal',
        'Streetlight': 'Electricity',
        'Water Leak': 'Water Department',
        'Other': 'General'
      };
      return deptMap[this.category] || 'General';
    }
  }
}, {
  timestamps: true
});

export default mongoose.model('Issue', issueSchema);