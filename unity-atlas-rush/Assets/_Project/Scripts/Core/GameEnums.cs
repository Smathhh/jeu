namespace AtlasRush.Core
{
    public enum Lane
    {
        Left = -1,
        Center = 0,
        Right = 1
    }

    public enum CharacterRarity
    {
        Common = 0,
        Rare = 1,
        Epic = 2,
        Legendary = 3
    }

    public enum FaceExpression
    {
        Neutral = 0,
        Happy = 1,
        Scared = 2,
        Focused = 3,
        CrashKO = 4,
        Victory = 5,
        Wink = 6
    }

    public enum BodyMorph
    {
        Slim = 0,
        Athletic = 1,
        Compact = 2,
        Tall = 3,
        Broad = 4,
        Agile = 5,
        Stocky = 6,
        Heroic = 7
    }

    public enum AccessoryType
    {
        None = 0,
        Cap = 1,
        Beanie = 2,
        Glasses = 3,
        Headphones = 4,
        Backpack = 5,
        CyberVisor = 6,
        Crown = 7
    }

    public enum QualityPreset
    {
        Low = 0,
        Medium = 1,
        High = 2
    }

    public enum AppLanguage
    {
        FR = 0,
        EN = 1,
        AR = 2
    }

    public enum MissionType
    {
        Coins = 0,
        Distance = 1,
        Jumps = 2,
        Rolls = 3,
        LaneChanges = 4,
        PowerUps = 5,
        Score = 6,
        NearMiss = 7,
        Runs = 8
    }
}
