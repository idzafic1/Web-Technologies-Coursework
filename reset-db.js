const { sequelize } = require('./models');
async function reset() {
    try {
        await sequelize.sync({ force: true });
        console.log('Baza je uspješno resetovana.');
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}
reset();
