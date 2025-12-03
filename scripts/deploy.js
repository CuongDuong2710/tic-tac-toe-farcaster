const hre = require("hardhat");

async function main() {
    console.log("Deploying TicTacToeNFT contract...");

    const TicTacToeNFT = await hre.ethers.getContractFactory("TicTacToeNFT");
    const ticTacToeNFT = await TicTacToeNFT.deploy();

    await ticTacToeNFT.waitForDeployment();

    const address = await ticTacToeNFT.getAddress();

    console.log("TicTacToeNFT deployed to:", address);
    console.log("Verify with:");
    console.log(`npx hardhat verify --network base ${address}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
