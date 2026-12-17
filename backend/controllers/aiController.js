const axios = require('axios');

const optimizeRoute = async (req, res) => {
    try {
        const {
            start_location_id,
            start_point,
            start_time,
            destinations,
            locations,
            travel_time_matrix_minutes,
            time_matrix,
        } = req.body;

        const rawLocations = locations || destinations;
        const matrix = time_matrix || travel_time_matrix_minutes;

        if (!rawLocations || !Array.isArray(rawLocations) || rawLocations.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Data 'locations' atau 'destinations' wajib diisi dan berupa array.",
            });
        }

        if (!matrix || !Array.isArray(matrix) || matrix.length === 0 || !Array.isArray(matrix[0])) {
            return res.status(400).json({
                success: false,
                message: "Data 'time_matrix' wajib diisi dan berupa array 2 dimensi.",
            });
        }

        // Ambil URL AI Engine & bersihkan trailing slash jika ada
        const AI_ENGINE_URL = (process.env.AI_ENGINE_URL || 'http://127.0.0.1:8000')
            .trim()
            .replace(/\/$/, '');

        // Normalisasi payload agar sesuai skema FastAPI
        const formattedLocations = rawLocations.map((loc, index) => {
            const rawDuration = loc.duration ?? loc.visit_duration_minutes;
            const parsedDuration = Number(rawDuration);
            const duration =
                rawDuration !== undefined &&
                rawDuration !== null &&
                rawDuration !== '' &&
                Number.isFinite(parsedDuration) &&
                parsedDuration >= 0
                    ? parsedDuration
                    : 90;

            const parsedLat = Number(loc.lat);
            const parsedLng = Number(loc.lng);

            return {
                id: loc.id !== undefined && loc.id !== null ? String(loc.id) : `id-${index}`,
                name: String(loc.name || `Destinasi ${index + 1}`),
                lat: loc.lat !== undefined && loc.lat !== null && loc.lat !== '' && Number.isFinite(parsedLat) ? parsedLat : null,
                lng: loc.lng !== undefined && loc.lng !== null && loc.lng !== '' && Number.isFinite(parsedLng) ? parsedLng : null,
                duration,
            };
        });

        const aiResponse = await axios.post(
            `${AI_ENGINE_URL}/optimize`,
            {
                start_point: String(start_point || start_location_id || '1'),
                start_time: start_time || '08:00',
                locations: formattedLocations,
                time_matrix: matrix,
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                },
                timeout: 60000, // 60 detik untuk antisipasi cold start Render Free tier
            }
        );

        return res.status(200).json({
            success: true,
            message: 'Rute berhasil dioptimasi',
            data: aiResponse.data,
        });
    } catch (error) {
        console.error(
            'Error memanggil AI Engine:',
            error.response ? error.response.data : error.message
        );
        const statusCode = error.code === 'ECONNABORTED' ? 504 : 502;
        return res.status(statusCode).json({
            success: false,
            message:
                error.code === 'ECONNABORTED'
                    ? 'AI Engine timeout (kemungkinan sedang bangun dari mode sleep)'
                    : 'Gagal terhubung ke AI Engine',
            error: error.response ? error.response.data : error.message,
        });
    }
};

module.exports = { optimizeRoute };